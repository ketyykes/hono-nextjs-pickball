// components/matchmaker/SessionRecapDialog.test.tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MockInstance } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import { downloadBlob } from "@/components/scoreboard/recording/downloadBlob";
import { renderRecapPng } from "@/lib/matchmaker/recap-canvas";
import zhTW from "@/messages/zh-TW.json";
import { SessionRecapDialog } from "./SessionRecapDialog";

vi.mock("@/lib/matchmaker/recap-canvas", () => ({ renderRecapPng: vi.fn() }));
vi.mock("@/components/scoreboard/recording/downloadBlob", () => ({ downloadBlob: vi.fn() }));

const recapMessages = zhTW.matchmakerHistory.recap;
const FILE_NAME = "pickleball-recap-20261223.png";

const entries: MatchHistoryEntry[] = [
	{
		matchId: "m1",
		courtNumber: 1,
		playedAt: new Date(2026, 11, 23, 10).toISOString(),
		format: "singles",
		teamA: { players: [{ id: "p1", name: "甲", ratingBefore: 3, ratingAfter: 3.1 }], rating: 3 },
		teamB: { players: [{ id: "p2", name: "乙", ratingBefore: 3, ratingAfter: 2.9 }], rating: 3 },
		scoreA: 11,
		scoreB: 7,
		winner: "teamA",
	},
];

function pngBlob(content: string): Blob {
	return new Blob([content], { type: "image/png" });
}

/** 由測試決定何時完成的 Promise */
function createDeferred<T>() {
	let resolve!: (value: T) => void;
	let reject!: (reason: unknown) => void;
	const promise = new Promise<T>((onResolve, onReject) => {
		resolve = onResolve;
		reject = onReject;
	});
	return { promise, resolve, reject };
}

function setNavigatorMethod(name: "share" | "canShare", value: unknown): void {
	Object.defineProperty(navigator, name, { configurable: true, value });
}

function openDialog(): void {
	render(<SessionRecapDialog entries={entries} />);
	fireEvent.click(screen.getByRole("button", { name: recapMessages.trigger }));
}

function saveButton(): HTMLButtonElement {
	return screen.getByRole<HTMLButtonElement>("button", { name: recapMessages.save });
}

/** 分享進行中以 aria-disabled 標示；用 disabled 的話，按鈕上的焦點會掉到 body。 */
function isSaving(): boolean {
	const button = saveButton();
	expect(button.disabled).toBe(false);
	return button.getAttribute("aria-disabled") === "true";
}

function hideNamesCheckbox(): HTMLInputElement {
	return screen.getByRole<HTMLInputElement>("checkbox", { name: recapMessages.hideNames });
}

let createObjectURL: MockInstance<typeof URL.createObjectURL>;
let revokeObjectURL: MockInstance<typeof URL.revokeObjectURL>;

beforeEach(() => {
	// 預設永遠不完成；需要產圖結果的測試自行覆寫
	vi.mocked(renderRecapPng).mockReturnValue(new Promise(() => {}));
	let urlCount = 0;
	createObjectURL = vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
		urlCount += 1;
		return `blob:recap-${urlCount}`;
	});
	revokeObjectURL = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
});

afterEach(() => {
	cleanup();
	Reflect.deleteProperty(navigator, "share");
	Reflect.deleteProperty(navigator, "canShare");
	// restoreAllMocks 不清除 vi.fn() 的呼叫紀錄與回傳設定，兩者都要
	vi.resetAllMocks();
	vi.restoreAllMocks();
});

describe("SessionRecapDialog", () => {
	it("開啟後產生預覽並提示圖片包含球員姓名", async () => {
		const drawing = createDeferred<Blob>();
		vi.mocked(renderRecapPng).mockReturnValue(drawing.promise);

		openDialog();

		const status = screen.getByRole("status");
		expect(status.textContent).toBe(recapMessages.drawing);
		expect(saveButton().disabled).toBe(true);
		expect(vi.mocked(renderRecapPng).mock.calls[0][2]).toBe(false);
		const describedBy = hideNamesCheckbox().getAttribute("aria-describedby") ?? "";
		expect(document.getElementById(describedBy)?.textContent).toBe(recapMessages.namesNotice);

		await act(async () => drawing.resolve(pngBlob("named")));

		const preview = screen.getByRole("img");
		expect(preview.getAttribute("src")).toBe("blob:recap-1");
		expect(preview.getAttribute("alt")).toBe("戰報圖片預覽：1 場、2 人、總得分 18");
		// 狀態列常駐，內容改變時報讀器才會讀出「可以分享了」
		expect(status.isConnected).toBe(true);
		expect(status.textContent).toBe(recapMessages.ready);
		expect(saveButton().disabled).toBe(false);
	});

	it("勾選隱藏姓名後收起舊圖並重新產圖，完成前不能分享", async () => {
		const redrawing = createDeferred<Blob>();
		vi.mocked(renderRecapPng)
			.mockResolvedValueOnce(pngBlob("named"))
			.mockReturnValueOnce(redrawing.promise);
		openDialog();
		await screen.findByRole("img");

		fireEvent.click(hideNamesCheckbox());

		expect(screen.queryByRole("img")).toBeNull();
		expect(saveButton().disabled).toBe(true);
		expect(revokeObjectURL).toHaveBeenCalledWith("blob:recap-1");
		expect(vi.mocked(renderRecapPng)).toHaveBeenCalledTimes(2);
		expect(vi.mocked(renderRecapPng).mock.calls[1][2]).toBe(true);

		await act(async () => redrawing.resolve(pngBlob("hidden")));

		expect(screen.getByRole("img").getAttribute("src")).toBe("blob:recap-2");
		expect(screen.getByText(recapMessages.hiddenNotice)).not.toBeNull();
		expect(screen.queryByText(recapMessages.namesNotice)).toBeNull();
		expect(saveButton().disabled).toBe(false);
	});

	it("重新產圖期間保留圖片高度，隱藏姓名的文字也有 44px 觸控高度", async () => {
		vi.mocked(renderRecapPng)
			.mockResolvedValueOnce(pngBlob("named"))
			.mockReturnValueOnce(new Promise(() => {}));
		openDialog();
		const frame = screen.getByTestId("recap-preview");
		// 只有一場的圖片為 1080 × 1080，見 recap-scene.test.ts
		expect(frame.style.aspectRatio).toBe("1080 / 1080");
		expect((await screen.findByRole("img")).parentElement).toBe(frame);

		fireEvent.click(hideNamesCheckbox());

		expect(screen.queryByRole("img")).toBeNull();
		expect(frame.isConnected).toBe(true);
		expect(frame.style.aspectRatio).toBe("1080 / 1080");
		// 捲動容器是 flex，不禁止收縮的話空框會被壓扁
		expect([...frame.classList]).toContain("shrink-0");
		// 觸控高度加在可點的標籤上，加在外層容器時點了沒有反應
		expect([...screen.getByText(recapMessages.hideNames).classList]).toContain("max-md:min-h-11");
	});

	it("較晚完成的舊圖不會取代隱藏姓名的圖", async () => {
		const named = createDeferred<Blob>();
		const hidden = createDeferred<Blob>();
		vi.mocked(renderRecapPng).mockReturnValueOnce(named.promise).mockReturnValueOnce(hidden.promise);
		openDialog();
		fireEvent.click(hideNamesCheckbox());

		await act(async () => hidden.resolve(pngBlob("hidden")));
		await act(async () => named.resolve(pngBlob("named")));

		expect(screen.getByRole("img").getAttribute("src")).toBe("blob:recap-1");
		expect(createObjectURL).toHaveBeenCalledTimes(1);

		fireEvent.click(saveButton());
		await waitFor(() => expect(downloadBlob).toHaveBeenCalledTimes(1));
		expect(await vi.mocked(downloadBlob).mock.calls[0][0].text()).toBe("hidden");
	});

	it("產圖失敗時顯示說明且不能分享", async () => {
		vi.mocked(renderRecapPng).mockRejectedValue(new Error("no canvas"));

		openDialog();

		expect((await screen.findByRole("alert")).textContent).toBe(recapMessages.failed);
		expect(screen.getByRole("status").textContent).toBe("");
		expect(screen.queryByRole("img")).toBeNull();
		expect(saveButton().disabled).toBe(true);
	});

	it("關閉後釋放預覽圖，重新開啟時恢復顯示姓名", async () => {
		const user = userEvent.setup();
		vi.mocked(renderRecapPng)
			.mockResolvedValueOnce(pngBlob("named"))
			.mockResolvedValueOnce(pngBlob("hidden"));
		openDialog();
		await screen.findByRole("img");
		fireEvent.click(hideNamesCheckbox());
		expect((await screen.findByRole("img")).getAttribute("src")).toBe("blob:recap-2");

		await user.keyboard("{Escape}");

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(revokeObjectURL).toHaveBeenLastCalledWith("blob:recap-2");

		await user.click(screen.getByRole("button", { name: recapMessages.trigger }));

		expect(hideNamesCheckbox().checked).toBe(false);
		expect(vi.mocked(renderRecapPng)).toHaveBeenCalledTimes(3);
		expect(vi.mocked(renderRecapPng).mock.calls[2][2]).toBe(false);
	});

	it("支援分享檔案時在點擊當下開啟系統分享，取消時不下載", async () => {
		const sharing = createDeferred<void>();
		const share = vi.fn((data: { files: File[] }) => {
			void data;
			return sharing.promise;
		});
		setNavigatorMethod("share", share);
		setNavigatorMethod("canShare", () => true);
		vi.mocked(renderRecapPng).mockResolvedValue(pngBlob("named"));
		openDialog();
		await screen.findByRole("img");

		fireEvent.click(saveButton());

		// 不等待：iPhone 只接受在點擊處理結束前呼叫
		expect(share).toHaveBeenCalledTimes(1);
		const [file] = share.mock.calls[0][0].files;
		expect(file.name).toBe(FILE_NAME);
		expect(file.type).toBe("image/png");
		expect(isSaving()).toBe(true);

		await act(async () => sharing.reject(new DOMException("Share canceled", "AbortError")));

		await waitFor(() => expect(isSaving()).toBe(false));
		expect(downloadBlob).not.toHaveBeenCalled();
	});

	it("分享期間按鈕以 aria-disabled 停用，再點一次不會重複開啟系統分享", async () => {
		const share = vi.fn(() => new Promise<void>(() => {}));
		setNavigatorMethod("share", share);
		setNavigatorMethod("canShare", () => true);
		vi.mocked(renderRecapPng).mockResolvedValue(pngBlob("named"));
		openDialog();
		await screen.findByRole("img");
		expect(isSaving()).toBe(false);

		fireEvent.click(saveButton());
		expect(isSaving()).toBe(true);
		fireEvent.click(saveButton());

		expect(share).toHaveBeenCalledTimes(1);
		expect(downloadBlob).not.toHaveBeenCalled();
		// 整顆按鈕變淡時焦點框也會跟著變淡，所以只淡化底色；disabled: 的按鈕無法取得焦點，不列入
		const classes = [...saveButton().classList];
		expect(classes).toContain("aria-disabled:bg-primary/50");
		expect(classes.filter((name) => /^(?!disabled:)(?:[^:]+:)*opacity-/.test(name))).toEqual([]);
	});

	it("不支援分享檔案時下載圖片", async () => {
		vi.mocked(renderRecapPng).mockResolvedValue(pngBlob("named"));
		openDialog();
		await screen.findByRole("img");

		fireEvent.click(saveButton());

		await waitFor(() => expect(isSaving()).toBe(false));
		expect(downloadBlob).toHaveBeenCalledTimes(1);
		const [file, fileName] = vi.mocked(downloadBlob).mock.calls[0];
		expect(fileName).toBe(FILE_NAME);
		expect(file.type).toBe("image/png");
		expect(await file.text()).toBe("named");

		// 有分享功能但不接受檔案時也是下載
		const share = vi.fn();
		setNavigatorMethod("share", share);
		setNavigatorMethod("canShare", () => false);
		fireEvent.click(saveButton());

		await waitFor(() => expect(downloadBlob).toHaveBeenCalledTimes(2));
		expect(share).not.toHaveBeenCalled();
		await waitFor(() => expect(isSaving()).toBe(false));
	});
});
