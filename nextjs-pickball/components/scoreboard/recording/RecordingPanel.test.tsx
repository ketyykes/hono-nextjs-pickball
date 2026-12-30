import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	applySaveReport,
	type RecordingResult,
	type RecordingSnapshot,
} from "@/lib/scoreboard/recording/session-store";
import { saveVideo, type SaveVideoResult } from "@/lib/scoreboard/recording/save-video";
import zhMessages from "@/messages/zh-TW.json";
import { downloadBlob } from "./downloadBlob";
import { RecordingPanel, type RecordingPanelActions } from "./RecordingPanel";

// 存影片與下載字幕走瀏覽器 I/O，元件測試只確認有被以正確檔名呼叫
vi.mock("./downloadBlob", () => ({ downloadBlob: vi.fn() }));
vi.mock("@/lib/scoreboard/recording/save-video", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/scoreboard/recording/save-video")>()),
	saveVideo: vi.fn().mockResolvedValue("shared"),
}));

function buildSnapshot(patch: Partial<RecordingSnapshot> = {}): RecordingSnapshot {
	return {
		phase: "preview",
		support: "supported",
		quality: "720p",
		actual: { width: 1280, height: 720 },
		tier: "720p",
		errorKind: null,
		startedAt: null,
		limitMs: 20 * 60 * 1000,
		warned: false,
		collapsed: false,
		result: null,
		stream: null,
		overlayEnabled: false,
		overlayAvailable: true,
		// 未合成時輸出串流就是相機串流
		outputStream: patch.stream ?? null,
		...patch,
	};
}

function buildResult(patch: Partial<RecordingResult> = {}): RecordingResult {
	return {
		blob: new Blob(["video"], { type: "video/webm" }),
		mimeType: "video/webm",
		extension: "webm",
		baseName: "pickleball-20260305-0907",
		durationMs: 123_000,
		sizeBytes: 12_400_000,
		actual: null,
		srt: "1\n00:00:00,000 --> 00:00:01,000\n我方 0 : 0 對方\n",
		stopReason: "manual",
		savedBy: null,
		saveStatus: "idle",
		...patch,
	};
}

function buildActions(elapsedMs = 0): RecordingPanelActions {
	return {
		stop: vi.fn().mockResolvedValue(undefined),
		reportSave: vi.fn(),
		discard: vi.fn().mockResolvedValue(undefined),
		finishResult: vi.fn().mockResolvedValue(undefined),
		setQuality: vi.fn().mockResolvedValue(undefined),
		setCollapsed: vi.fn(),
		retry: vi.fn().mockResolvedValue(undefined),
		closeCamera: vi.fn(),
		setOverlayEnabled: vi.fn(),
		getElapsedMs: vi.fn().mockReturnValue(elapsedMs),
	};
}

function renderPanel(
	snapshot: RecordingSnapshot,
	actions: RecordingPanelActions = buildActions(),
	onStart: () => void = vi.fn(),
) {
	return render(<RecordingPanel snapshot={snapshot} actions={actions} onStart={onStart} />);
}

/** 手機瀏覽器：支援以系統分享選單分享檔案（happy-dom 沒有這兩個方法） */
function supportFileSharing(): void {
	Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });
	Object.defineProperty(navigator, "share", { configurable: true, value: async () => {} });
}

// 以工作階段真正的狀態轉換更新成果，讓「按下 → 回報 → 畫面」整段都測得到
function renderResult(actions: RecordingPanelActions, initial: RecordingResult = buildResult()) {
	let result = initial;
	const renderCurrent = () => (
		<RecordingPanel
			snapshot={buildSnapshot({ phase: "result", result })}
			actions={actions}
			onStart={vi.fn()}
		/>
	);
	const view = render(renderCurrent());
	vi.mocked(actions.reportSave).mockImplementation((blob, report) => {
		expect(blob).toBe(result.blob);
		result = applySaveReport(result, report);
		view.rerender(renderCurrent());
	});
	return {
		region: screen.getByRole("region", { name: "錄影" }),
		getResult: () => result,
	};
}

const LOST_MESSAGE =
	"讀不到這段影片，無法存檔，可能是切到其他 App 時被瀏覽器清掉了。請重新整理頁面再錄，錄完先存檔。";

function buttonIn(region: HTMLElement, name: string): HTMLButtonElement {
	return within(region).getByRole<HTMLButtonElement>("button", { name });
}

beforeEach(() => {
	vi.mocked(downloadBlob).mockClear();
	vi.mocked(saveVideo).mockClear();
});

afterEach(() => {
	vi.restoreAllMocks();
	Reflect.deleteProperty(navigator, "canShare");
	Reflect.deleteProperty(navigator, "share");
});

describe("RecordingPanel", () => {
	it("不支援錄影時懸浮框說明原因且不提供開始錄影", () => {
		const actions = buildActions();
		const onStart = vi.fn();
		renderPanel(buildSnapshot({ phase: "unsupported", support: "unsupported-browser" }), actions, onStart);

		const region = screen.getByRole("region", { name: "錄影" });
		expect(
			within(region).getByText("此瀏覽器不支援錄影，請改用 Safari 或 Chrome 開啟"),
		).toBeTruthy();
		expect(within(region).queryByRole("button", { name: "開始錄影" })).toBeNull();
		expect(onStart).not.toHaveBeenCalled();
		expect(actions.retry).not.toHaveBeenCalled();
		expect(actions.setQuality).not.toHaveBeenCalled();
	});

	it("所選畫質高於實際畫質時顯示已改用的實際解析度", () => {
		renderPanel(buildSnapshot({ quality: "1080p", actual: { width: 1280, height: 720 }, tier: "720p" }));

		expect(screen.getByText("實際畫質 1280×720")).toBeTruthy();
		expect(screen.getByText("相機不支援 1080p，已改用 1280×720")).toBeTruthy();
		expect(
			screen.getByText("1080p 檔案約為 720p 的兩倍，長時間錄影較容易因記憶體不足而中斷"),
		).toBeTruthy();
	});

	it("錄影中畫質選項停用", async () => {
		const user = userEvent.setup();
		const actions = buildActions();
		const { rerender } = renderPanel(buildSnapshot({ phase: "preview" }), actions);

		// 選畫質後面板會進入 opening：群組不可卸載，否則鍵盤焦點掉到 body、方向鍵就失效
		await user.click(screen.getByRole("radio", { name: "1080p" }));
		expect(actions.setQuality).toHaveBeenCalledWith("1080p");
		rerender(
			<RecordingPanel
				snapshot={buildSnapshot({ phase: "opening", quality: "1080p", actual: null })}
				actions={actions}
				onStart={vi.fn()}
			/>,
		);
		expect(screen.getByRole("radiogroup", { name: "畫質" })).toBeTruthy();
		expect(document.activeElement).toBe(screen.getByRole("radio", { name: "1080p" }));

		rerender(
			<RecordingPanel
				snapshot={buildSnapshot({ phase: "recording", startedAt: 0 })}
				actions={actions}
				onStart={vi.fn()}
			/>,
		);

		const group = screen.getByRole("radiogroup", { name: "畫質" });
		const radios = within(group).getAllByRole("radio");
		expect(radios.map((radio) => radio.textContent)).toEqual(["720p", "1080p"]);
		for (const radio of radios) {
			expect((radio as HTMLButtonElement).disabled).toBe(true);
		}
		expect(radios[0].getAttribute("aria-checked")).toBe("true");
		expect(radios[1].getAttribute("aria-checked")).toBe("false");
		// 錄影中須先停止錄影才能關閉相機
		const region = screen.getByRole("region", { name: "錄影" });
		expect(within(region).queryByRole("button", { name: "關閉相機" })).toBeNull();
	});

	it("錄影中顯示經過時間與上限，接近上限時顯示提示", () => {
		const recording = buildSnapshot({
			phase: "recording",
			startedAt: 0,
			limitMs: 20 * 60 * 1000,
			warned: true,
		});

		for (const collapsed of [false, true]) {
			const { unmount } = renderPanel({ ...recording, collapsed }, buildActions(18 * 60_000 + 5_000));
			expect(screen.getByText("錄影中 18:05／20:00")).toBeTruthy();
			expect(screen.getByText("錄影將在 2 分鐘後自動停止")).toBeTruthy();
			unmount();
		}
	});

	it("存檔畫面提供存影片、下載字幕與放棄影片，未存檔時不能開始下一段", async () => {
		const user = userEvent.setup();
		const actions = buildActions();
		const { region, getResult } = renderResult(
			actions,
			buildResult({ actual: { width: 1280, height: 720 } }),
		);

		expect(within(region).getByText("錄影長度 02:03 · 約 12 MB")).toBeTruthy();
		expect(within(region).getByText("實際畫質 1280×720")).toBeTruthy();
		expect(within(region).getByRole("button", { name: "存影片" })).toBeTruthy();
		expect(within(region).getByRole("button", { name: "下載字幕檔（SRT）" })).toBeTruthy();
		expect(within(region).getByRole("button", { name: "放棄影片" })).toBeTruthy();
		expect(
			within(region).getByText("請先存檔或放棄這段影片，才能開始下一段"),
		).toBeTruthy();
		expect(within(region).queryByRole("button", { name: "開始錄影" })).toBeNull();

		// iPhone 的分享必須在使用者手勢內直接呼叫：同步點擊後不經 await 就已呼叫 saveVideo
		fireEvent.click(within(region).getByRole("button", { name: "存影片" }));
		expect(saveVideo).toHaveBeenCalledTimes(1);
		await waitFor(() => expect(getResult().savedBy).toBe("share"));
		vi.mocked(saveVideo).mockClear();

		// 分享進行中按鈕停用（避免連點讓 navigator.share 丟 InvalidStateError），結束後恢復
		let finishSharing: (outcome: SaveVideoResult) => void = () => {};
		vi.mocked(saveVideo).mockReturnValueOnce(
			new Promise((resolve) => {
				finishSharing = resolve;
			}),
		);
		await user.click(within(region).getByRole("button", { name: "存影片" }));
		expect((within(region).getByRole("button", { name: "存影片" }) as HTMLButtonElement).disabled).toBe(true);
		await act(async () => {
			finishSharing("cancelled");
		});
		expect((within(region).getByRole("button", { name: "存影片" }) as HTMLButtonElement).disabled).toBe(false);
		vi.mocked(saveVideo).mockClear();

		// 存影片：檔名與型別正確
		await user.click(within(region).getByRole("button", { name: "存影片" }));
		expect(saveVideo).toHaveBeenCalledTimes(1);
		const [savedFile] = vi.mocked(saveVideo).mock.calls[0];
		expect(savedFile.name).toBe("pickleball-20260305-0907.webm");
		expect(savedFile.type).toBe("video/webm");
		// 分享不成而改為下載時，同樣要用一般檔案的型別（理由見 downloadVideoFile）
		vi.mocked(saveVideo).mock.calls[0][1].download(savedFile, savedFile.name);
		expect(vi.mocked(downloadBlob).mock.calls[0][0].type).toBe("application/octet-stream");
		vi.mocked(downloadBlob).mockClear();

		await user.click(within(region).getByRole("button", { name: "下載字幕檔（SRT）" }));
		expect(downloadBlob).toHaveBeenCalledTimes(1);
		expect(vi.mocked(downloadBlob).mock.calls[0][1]).toBe("pickleball-20260305-0907.srt");

		// 放棄影片須先經確認
		await user.click(within(region).getByRole("button", { name: "放棄影片" }));
		const confirm = screen.getByRole("alertdialog", { name: "確定要放棄這段影片？" });
		expect(within(confirm).getByText("影片與字幕都會刪除，無法復原。")).toBeTruthy();
		expect(actions.discard).not.toHaveBeenCalled();
		await user.click(within(confirm).getByRole("button", { name: "放棄影片" }));
		expect(actions.discard).toHaveBeenCalledTimes(1);
	});

	it("取消分享後說明還沒存檔並提供下載影片", async () => {
		supportFileSharing();
		const user = userEvent.setup();
		const { region, getResult } = renderResult(buildActions());
		expect(within(region).queryByRole("button", { name: "下載影片" })).toBeNull();
		const announcer = within(region)
			.getByText("請先存檔或放棄這段影片，才能開始下一段")
			.closest('[aria-live="polite"]');
		expect(announcer).not.toBeNull();

		// 意料之外的錯誤與取消一樣要有回饋
		const failures = [() => Promise.resolve("cancelled" as const), () => Promise.reject(new Error("意外"))];
		for (const fail of failures) {
			vi.mocked(saveVideo).mockImplementationOnce(fail);
			await user.click(buttonIn(region, "存影片"));
			const message = await within(region).findByText(
				"還沒存檔。再按一次「存影片」，或改按「下載影片」。",
			);
			// 容器是同一個元素，讀屏才會唸出換掉的說明
			expect(announcer?.contains(message)).toBe(true);
			expect(getResult().savedBy).toBeNull();
			expect(buttonIn(region, "存影片").disabled).toBe(false);
		}

		await user.click(buttonIn(region, "下載影片"));
		expect(downloadBlob).toHaveBeenCalledTimes(1);
		const [file, fileName] = vi.mocked(downloadBlob).mock.calls[0];
		expect(fileName).toBe("pickleball-20260305-0907.webm");
		expect(file.type).toBe("application/octet-stream");
		expect(await file.text()).toBe("video");
		expect(getResult().savedBy).toBe("download");
	});

	it("分享選單沒有回應時仍可下載影片", async () => {
		supportFileSharing();
		const user = userEvent.setup();
		const { region, getResult } = renderResult(buildActions());
		vi.mocked(saveVideo).mockReturnValueOnce(new Promise(() => {}));

		await user.click(buttonIn(region, "存影片"));
		expect(buttonIn(region, "存影片").disabled).toBe(true);
		expect(buttonIn(region, "下載影片").disabled).toBe(false);

		await user.click(buttonIn(region, "下載影片"));
		expect(downloadBlob).toHaveBeenCalledTimes(1);
		expect(getResult().savedBy).toBe("download");
	});

	it("以下載存檔後說明影片位置", async () => {
		const user = userEvent.setup();
		const location =
			"已開始下載。iPhone 到「檔案」打開影片，按分享可存到「照片」。存好再按「完成」。";

		supportFileSharing();
		const { region } = renderResult(buildActions(), buildResult({ savedBy: "download" }));
		expect(within(region).getByText(location)).toBeTruthy();
		expect(buttonIn(region, "下載影片")).toBeTruthy();
		expect(buttonIn(region, "完成")).toBeTruthy();
		// 關閉會連影片一起清掉；還不確定存好之前不提供，只留要先確認的「完成」
		expect(within(region).queryByRole("button", { name: "關閉相機" })).toBeNull();

		// 再叫出分享又取消，不會變成「影片已存檔」或「還沒存檔」
		vi.mocked(saveVideo).mockResolvedValueOnce("cancelled");
		await user.click(buttonIn(region, "存影片"));
		await waitFor(() => expect(buttonIn(region, "存影片").disabled).toBe(false));
		expect(within(region).getByText(location)).toBeTruthy();

		// 分享完成就確定存好了
		await user.click(buttonIn(region, "存影片"));
		expect(await within(region).findByText("影片已存檔")).toBeTruthy();
		expect(within(region).queryByRole("button", { name: "下載影片" })).toBeNull();
		expect(buttonIn(region, "關閉相機")).toBeTruthy();

		// 已經存好了，再叫出一次分享也不必提供下載
		vi.mocked(saveVideo).mockReturnValueOnce(new Promise(() => {}));
		await user.click(buttonIn(region, "存影片"));
		expect(within(region).queryByRole("button", { name: "下載影片" })).toBeNull();
		cleanup();

		// 桌機不支援分享檔案，「存影片」本來就是下載：維持原本的說明，也不需要第二顆按鈕
		Reflect.deleteProperty(navigator, "canShare");
		Reflect.deleteProperty(navigator, "share");
		const desktop = renderResult(buildActions());
		vi.mocked(saveVideo).mockResolvedValueOnce("downloaded");
		await user.click(buttonIn(desktop.region, "存影片"));
		expect(await within(desktop.region).findByText("影片已存檔")).toBeTruthy();
		expect(buttonIn(desktop.region, "完成")).toBeTruthy();
		expect(within(desktop.region).queryByRole("button", { name: "下載影片" })).toBeNull();
	});

	it("分享途中影片資料才遺失時不下載空檔案", async () => {
		supportFileSharing();
		const user = userEvent.setup();
		const { region, getResult } = renderResult(buildActions());
		// 按下時影片還在，分享讀到一半才被清掉，接著改為下載
		vi.mocked(saveVideo).mockImplementationOnce(async (file, deps) => {
			vi.spyOn(Blob.prototype, "size", "get").mockReturnValue(0);
			deps.download(file, file.name);
			return "downloaded";
		});

		await user.click(buttonIn(region, "存影片"));

		expect(await within(region).findByText(LOST_MESSAGE)).toBeTruthy();
		expect(downloadBlob).not.toHaveBeenCalled();
		expect(getResult().savedBy).toBeNull();
	});

	it("影片資料已遺失時說明無法存檔", async () => {
		supportFileSharing();
		const cases = [
			{ press: "存影片", initial: buildResult({ stopReason: "interrupted" }), canFinish: false },
			// 下載後切到「檔案」再回來才被清掉：不可說成已存檔
			{ press: "下載影片", initial: buildResult({ savedBy: "download" }), canFinish: true },
		] as const;

		for (const { press, initial, canFinish } of cases) {
			const { region, getResult } = renderResult(buildActions(), initial);
			const size = vi.spyOn(Blob.prototype, "size", "get").mockReturnValue(0);

			// Safari 清掉影片的同時，非同步的畫面更新可能不再重畫，所以不等待就要看得到說明
			fireEvent.click(buttonIn(region, press));
			expect(within(region).getByText(LOST_MESSAGE)).toBeTruthy();
			expect(getResult().saveStatus).toBe("lost");
			expect(region.textContent).not.toContain("影片已存檔");
			// 「已錄到的部分仍可存檔」不再成立
			expect(region.textContent).not.toContain("仍可存檔");
			expect(buttonIn(region, "存影片").disabled).toBe(true);
			expect(within(region).queryByRole("button", { name: "下載影片" })).toBeNull();
			expect(within(region).queryByRole("button", { name: "完成" }) !== null).toBe(canFinish);
			size.mockRestore();
			cleanup();
		}
		expect(saveVideo).not.toHaveBeenCalled();
		expect(downloadBlob).not.toHaveBeenCalled();
	});

	it("中斷或離開後的存檔畫面說明停止原因", () => {
		const expectations = [
			["interrupted", "錄影已中斷（離開了此頁面或相機被系統停止），已錄到的部分仍可存檔"],
			["left-page", "離開計分板時錄影已自動停止，已錄到的部分仍可存檔"],
		] as const;

		for (const [stopReason, message] of expectations) {
			const { unmount } = renderPanel(
				buildSnapshot({ phase: "result", result: buildResult({ stopReason }) }),
			);
			expect(screen.getByText(message)).toBeTruthy();
			unmount();
		}
	});

	it("預覽中提示勿切換 App 或鎖定螢幕", async () => {
		const user = userEvent.setup();
		const onStart = vi.fn();
		renderPanel(buildSnapshot({ phase: "preview" }), buildActions(), onStart);

		expect(screen.getByText("錄影中請勿切換 App 或鎖定螢幕，否則錄影會中斷")).toBeTruthy();
		const start = screen.getByRole("button", { name: "開始錄影" }) as HTMLButtonElement;
		expect(start.disabled).toBe(false);
		await user.click(start);
		expect(onStart).toHaveBeenCalledTimes(1);
	});

	it("預覽時可切換影片顯示比分", async () => {
		const user = userEvent.setup();
		const actions = buildActions();
		renderPanel(buildSnapshot({ phase: "preview", overlayEnabled: false, overlayAvailable: true }), actions);

		const toggle = screen.getByRole("switch", { name: "影片顯示比分" });
		expect(toggle.getAttribute("aria-checked")).toBe("false");
		expect((toggle as HTMLButtonElement).disabled).toBe(false);
		// 可合成時沒有說明文字，不可指向不存在的 id
		expect(toggle.getAttribute("aria-describedby")).toBeNull();

		await user.click(toggle);
		expect(actions.setOverlayEnabled).toHaveBeenCalledTimes(1);
		expect(actions.setOverlayEnabled).toHaveBeenCalledWith(true);
	});

	it("錄影中影片顯示比分開關停用", () => {
		renderPanel(
			buildSnapshot({ phase: "recording", startedAt: 0, overlayEnabled: true, overlayAvailable: true }),
		);

		const toggle = screen.getByRole("switch", { name: "影片顯示比分" });
		expect(toggle.getAttribute("aria-checked")).toBe("true");
		expect((toggle as HTMLButtonElement).disabled).toBe(true);
	});

	it("預覽影像接上輸出串流", () => {
		const stream = new MediaStream();
		const outputStream = new MediaStream();
		const { container, rerender } = renderPanel(
			buildSnapshot({ phase: "preview", stream, outputStream: stream }),
		);
		expect(container.querySelector("video")?.srcObject).toBe(stream);
		rerender(
			<RecordingPanel
				snapshot={buildSnapshot({ phase: "preview", stream, outputStream })}
				actions={buildActions()}
				onStart={vi.fn()}
			/>,
		);

		const video = container.querySelector("video");
		expect(video?.srcObject).toBe(outputStream);

		// 預覽中切換合成：相機串流不變、輸出串流換掉，預覽要跟著換
		const nextOutput = new MediaStream();
		rerender(
			<RecordingPanel
				snapshot={buildSnapshot({ phase: "preview", stream, outputStream: nextOutput })}
				actions={buildActions()}
				onStart={vi.fn()}
			/>,
		);
		expect(container.querySelector("video")?.srcObject).toBe(nextOutput);
	});

	it("無法合成時開關停用並說明將錄製原始畫面", () => {
		renderPanel(buildSnapshot({ phase: "preview", overlayEnabled: true, overlayAvailable: false }));

		const toggle = screen.getByRole("switch", { name: "影片顯示比分" });
		expect((toggle as HTMLButtonElement).disabled).toBe(true);
		expect(toggle.getAttribute("aria-checked")).toBe("false");
		expect(screen.getByText(zhMessages.recording.overlay.unavailable)).toBeTruthy();
		const describedBy = toggle.getAttribute("aria-describedby");
		expect(describedBy).toBeTruthy();
		expect(document.getElementById(describedBy ?? "")?.textContent).toBe(
			zhMessages.recording.overlay.unavailable,
		);
	});
});
