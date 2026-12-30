import { afterEach, describe, expect, it, vi } from "vitest";
import { getDefaultNormalizer, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type {
	RecordingResult,
	RecordingSnapshot,
} from "@/lib/scoreboard/recording/session-store";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { saveVideo } from "@/lib/scoreboard/recording/save-video";
import en from "@/messages/en.json";
import { RecordingPanel, type RecordingPanelActions } from "./RecordingPanel";

// 存影片與下載字幕走瀏覽器 I/O，這裡只關心畫面文字
vi.mock("./downloadBlob", () => ({ downloadBlob: vi.fn() }));
vi.mock("@/lib/scoreboard/recording/save-video", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/scoreboard/recording/save-video")>()),
	saveVideo: vi.fn().mockResolvedValue("shared"),
}));

// 中文比對不可合併空白也不可修剪，才抓得到「多一個空白」這類變異
const EXACT_TEXT = { normalizer: getDefaultNormalizer({ collapseWhitespace: false, trim: false }) };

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
		srt: "1\n00:00:00,000 --> 00:00:01,000\nUs 0 : 0 Them\n",
		stopReason: "manual",
		videoSaved: false,
		...patch,
	};
}

function buildActions(elapsedMs = 0): RecordingPanelActions {
	return {
		stop: vi.fn().mockResolvedValue(undefined),
		markVideoSaved: vi.fn(),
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
	wakeLockUnavailable = false,
) {
	return render(
		<RecordingPanel
			snapshot={snapshot}
			actions={actions}
			onStart={vi.fn()}
			wakeLockUnavailable={wakeLockUnavailable}
		/>,
	);
}

afterEach(() => {
	Reflect.deleteProperty(navigator, "canShare");
	Reflect.deleteProperty(navigator, "share");
});

describe("RecordingPanel 英文語系", () => {
	it("英文語系的不支援說明與相機錯誤為英文", () => {
		setTestLocale("en");

		const unsupported = renderPanel(
			buildSnapshot({ phase: "unsupported", support: "insecure-context" }),
		);
		const region = screen.getByRole("region", { name: "Recording" });
		expect(within(region).getByText(en.recording.support.insecureContext)).toBeTruthy();
		expect(within(region).queryByRole("button", { name: "Start recording" })).toBeNull();
		expect(unsupported.container.textContent).not.toMatch(CJK_PATTERN);
		unsupported.unmount();

		const denied = renderPanel(buildSnapshot({ phase: "error", errorKind: "permission-denied" }));
		expect(screen.getByText(en.recording.cameraError.permissionDenied)).toBeTruthy();
		expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy();
		expect(denied.container.textContent).not.toMatch(CJK_PATTERN);
		denied.unmount();

		const notFound = renderPanel(buildSnapshot({ phase: "error", errorKind: "not-found" }));
		expect(screen.getByText("No camera found")).toBeTruthy();
		expect(notFound.container.textContent).not.toMatch(CJK_PATTERN);
		notFound.unmount();

		const unknown = renderPanel(buildSnapshot({ phase: "error", errorKind: "unknown" }));
		expect(screen.getByText(en.recording.cameraError.unknown)).toBeTruthy();
		expect(unknown.container.textContent).not.toMatch(CJK_PATTERN);
	});

	it("英文語系的錄影中計時、提示與存檔畫面為英文", async () => {
		setTestLocale("en");
		const user = userEvent.setup();

		const live = renderPanel(
			buildSnapshot({ phase: "recording", startedAt: 0, warned: true, limitMs: 10 * 60_000 }),
			buildActions(8 * 60_000 + 5_000),
		);
		expect(screen.getByText(/^Recording \d{2}:\d{2} \/ \d{2}:\d{2}$/)).toBeTruthy();
		expect(screen.getByText("Recording 08:05 / 10:00")).toBeTruthy();
		expect(screen.getByText(en.recording.panel.limitWarning)).toBeTruthy();
		expect(screen.getByText("Recording stops automatically in 2 minutes")).toBeTruthy();
		expect(screen.getByRole("button", { name: "Stop recording" })).toBeTruthy();
		expect(screen.getByRole("button", { name: "Collapse recording window" })).toBeTruthy();
		expect(live.container.textContent).not.toMatch(CJK_PATTERN);
		live.unmount();

		// 預覽：畫質、降級說明與各種提示
		const preview = renderPanel(
			buildSnapshot({ phase: "preview", quality: "1080p", actual: { width: 1280, height: 720 } }),
			buildActions(),
			true,
		);
		const group = screen.getByRole("radiogroup", { name: "Quality" });
		expect(group).toBeTruthy();
		expect(screen.getByText("Actual quality 1280×720")).toBeTruthy();
		expect(screen.getByText("Camera doesn't support 1080p; using 1280×720")).toBeTruthy();
		expect(screen.getByText(en.recording.quality.hint1080p)).toBeTruthy();
		expect(screen.getByText(en.recording.hints.wakeLockUnavailable)).toBeTruthy();
		expect(screen.getByText(en.recording.hints.stayInApp)).toBeTruthy();
		expect(screen.getByText("Can't keep the screen on; turn off auto-lock for now")).toBeTruthy();
		expect(screen.getByRole("button", { name: "Start recording" })).toBeTruthy();
		expect(screen.getByRole("button", { name: "Close camera" })).toBeTruthy();
		expect(preview.container.textContent).not.toMatch(CJK_PATTERN);
		preview.unmount();

		const collapsed = renderPanel(buildSnapshot({ phase: "preview", collapsed: true }));
		expect(screen.getByRole("button", { name: "Expand recording window" })).toBeTruthy();
		collapsed.unmount();

		// 存檔畫面：停止原因、長度與大小、各按鈕與放棄確認
		const result = renderPanel(
			buildSnapshot({
				phase: "result",
				result: buildResult({ stopReason: "interrupted", actual: { width: 1920, height: 1080 } }),
			}),
		);
		const region = screen.getByRole("region", { name: "Recording" });
		expect(within(region).getByText("Length 02:03 · about 12 MB")).toBeTruthy();
		expect(within(region).getByText("Actual quality 1920×1080")).toBeTruthy();
		expect(within(region).getByText(en.recording.stopReason.interrupted)).toBeTruthy();
		expect(region.textContent).toContain("Recording was interrupted (you left this page");
		expect(within(region).getByRole("button", { name: "Save video" })).toBeTruthy();
		expect(within(region).getByRole("button", { name: "Download captions (SRT)" })).toBeTruthy();
		expect(within(region).getByText(en.recording.result.saveFirst)).toBeTruthy();
		expect(within(region).getByText("Save or discard this video before recording another")).toBeTruthy();
		expect(region.textContent).not.toMatch(CJK_PATTERN);

		await user.click(within(region).getByRole("button", { name: "Discard video" }));
		const confirm = screen.getByRole("alertdialog", { name: "Discard this video?" });
		expect(within(confirm).getByText(en.recording.discardDialog.description)).toBeTruthy();
		expect(within(confirm).getByText("The video and captions will be deleted. This can't be undone.")).toBeTruthy();
		expect(within(confirm).getByRole("button", { name: "Cancel" })).toBeTruthy();
		expect(within(confirm).getByRole("button", { name: "Discard video" })).toBeTruthy();
		expect(confirm.textContent).not.toMatch(CJK_PATTERN);
		result.unmount();

		// 左頁停止原因與已存檔狀態
		const left = renderPanel(
			buildSnapshot({
				phase: "result",
				result: buildResult({ stopReason: "left-page", videoSaved: true }),
			}),
		);
		expect(screen.getByText(en.recording.stopReason.leftPage)).toBeTruthy();
		expect(screen.getByText("Video saved")).toBeTruthy();
		expect(screen.getByRole("button", { name: "Done" })).toBeTruthy();
		expect(left.container.textContent).not.toMatch(CJK_PATTERN);
		left.unmount();

		const limit = renderPanel(
			buildSnapshot({ phase: "result", result: buildResult({ stopReason: "limit" }) }),
		);
		expect(screen.getByText(en.recording.stopReason.limit)).toBeTruthy();
		expect(limit.container.textContent).not.toMatch(CJK_PATTERN);
	});

	it("英文介面的存檔結果說明不含中文", async () => {
		setTestLocale("en");
		Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });
		Object.defineProperty(navigator, "share", { configurable: true, value: async () => {} });
		const user = userEvent.setup();
		const messages = [
			["cancelled", false, "Not saved yet. Tap “Save video” again, or use “Download video” instead."],
			["downloaded", true, "Download started. On iPhone, open it in Files and tap Share to add it to Photos. Tap “Done” once saved."],
		] as const;

		for (const [outcome, videoSaved, message] of messages) {
			vi.mocked(saveVideo).mockResolvedValueOnce(outcome);
			const { container, unmount } = renderPanel(
				buildSnapshot({ phase: "result", result: buildResult({ videoSaved }) }),
			);
			await user.click(screen.getByRole("button", { name: "Save video" }));
			expect(await screen.findByText(message)).toBeTruthy();
			expect(screen.getByRole("button", { name: "Download video" })).toBeTruthy();
			expect(container.textContent).not.toMatch(CJK_PATTERN);
			unmount();
		}

		const lost = renderPanel(
			buildSnapshot({ phase: "result", result: buildResult({ blob: new Blob([]) }) }),
		);
		await user.click(screen.getByRole("button", { name: "Save video" }));
		expect(
			screen.getByText(
				"The browser has cleared this video, so it can't be saved. Next time, save it before switching apps.",
			),
		).toBeTruthy();
		expect(lost.container.textContent).not.toMatch(CJK_PATTERN);
	});

	it("中文語系的停止原因、相機錯誤與懸浮框提示與變更前逐字相同", () => {
		const limit = renderPanel(
			buildSnapshot({ phase: "result", result: buildResult({ stopReason: "limit" }) }),
		);
		expect(screen.getByText("已達錄影時間上限，已自動停止", EXACT_TEXT)).toBeTruthy();
		limit.unmount();

		const cameraErrors = [
			["permission-denied", "無法使用相機或麥克風：請在瀏覽器的網站設定允許相機與麥克風後重試"],
			["not-found", "找不到可用的相機"],
			["unknown", "無法開啟相機，請重試"],
		] as const;
		for (const [errorKind, message] of cameraErrors) {
			const { unmount } = renderPanel(buildSnapshot({ phase: "error", errorKind }));
			expect(screen.getByText(message, EXACT_TEXT)).toBeTruthy();
			expect(screen.getByRole("button", { name: "重試" }).textContent).toBe("重試");
			unmount();
		}

		const preview = renderPanel(buildSnapshot({ phase: "preview" }), buildActions(), true);
		expect(
			screen.getByText("無法保持螢幕常亮，請暫時關閉手機的自動鎖定", EXACT_TEXT),
		).toBeTruthy();
		expect(screen.getByRole("button", { name: "收合錄影視窗" }).getAttribute("aria-label")).toBe(
			"收合錄影視窗",
		);
		preview.unmount();

		const collapsed = renderPanel(buildSnapshot({ phase: "preview", collapsed: true }));
		expect(screen.getByRole("button", { name: "展開錄影視窗" }).getAttribute("aria-label")).toBe(
			"展開錄影視窗",
		);
		collapsed.unmount();

		renderPanel(
			buildSnapshot({ phase: "result", result: buildResult({ videoSaved: true }) }),
		);
		expect(screen.getByText("影片已存檔", EXACT_TEXT)).toBeTruthy();
	});

	it("英文懸浮框的影片顯示比分開關與說明", () => {
		setTestLocale("en");

		const available = renderPanel(buildSnapshot({ phase: "preview", overlayAvailable: true }));
		const toggle = screen.getByRole("switch", { name: "Show score in video" });
		expect(toggle.textContent).toBe("Score");
		expect(available.container.textContent).not.toMatch(CJK_PATTERN);
		available.unmount();

		const unavailable = renderPanel(
			buildSnapshot({ phase: "preview", overlayEnabled: true, overlayAvailable: false }),
		);
		expect(screen.getByText(en.recording.overlay.unavailable)).toBeTruthy();
		expect(unavailable.container.textContent).not.toMatch(CJK_PATTERN);
	});
});
