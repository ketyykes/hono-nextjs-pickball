// components/matchmaker/ExportActions.share.test.tsx
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ExportScene } from "@/lib/matchmaker/export-scene";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { ExportActions } from "./ExportActions";

const text = zhTW.matchmakerExport;
const ROUND_TEXT = "第 1 輪\n場地 1：甲 對 乙";
const NEXT_ROUND_TEXT = "第 2 輪\n場地 1：乙 對 丙";

const scene: ExportScene = { background: "#FFFFFF", width: 800, height: 300, title: "標題", courts: [] };

type ShareFn = (data: ShareData) => Promise<void>;

// happy-dom 的 navigator 沒有 share，設定後即代表瀏覽器支援系統分享
function stubShare() {
	const share = vi.fn<ShareFn>();
	Object.defineProperty(navigator, "share", { configurable: true, value: share });
	return share;
}

/** 由測試決定何時結束的系統分享；帶錯誤名稱代表以該錯誤拒絕 */
function pendingShare(share: ReturnType<typeof stubShare>): (errorName?: string) => void {
	let resolveShare: () => void = () => {};
	let rejectShare: (reason: unknown) => void = () => {};
	share.mockReturnValueOnce(
		new Promise<void>((resolve, reject) => {
			resolveShare = resolve;
			rejectShare = reject;
		}),
	);
	return (errorName) => {
		if (errorName === undefined) resolveShare();
		else rejectShare(new DOMException("", errorName));
	};
}

// userEvent.setup() 會換掉 clipboard，所以監看一律在它之後建立
function setupUser() {
	const user = userEvent.setup();
	const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
	return { user, writeText };
}

function actions(roundText: string | null, currentScene: ExportScene | null = scene) {
	return <ExportActions scene={currentScene} fileName="round-1.jpg" exportJpg={vi.fn()} roundText={roundText} />;
}

function buttonNamed(name: string): HTMLButtonElement {
	return screen.getByRole<HTMLButtonElement>("button", { name });
}

afterEach(() => {
	cleanup();
	Reflect.deleteProperty(navigator, "share");
	vi.restoreAllMocks();
	resetTestLocale();
});

describe("ExportActions 的分享對戰文字", () => {
	it("沒有回合時分享對戰文字停用並沿用既有說明，有回合時可點擊", () => {
		const view = render(actions(null, null));
		expect(buttonNamed(text.shareText).disabled).toBe(true);
		expect(screen.getByText(text.noRound)).not.toBeNull();
		expect(screen.queryByRole("status")).toBeNull();

		view.rerender(actions(ROUND_TEXT));
		for (const name of [text.exportJpg, text.print, text.shareText]) {
			expect(buttonNamed(name).disabled, name).toBe(false);
		}
		expect(screen.queryByText(text.noRound)).toBeNull();
		expect(screen.getByRole("status").textContent).toBe("");
	});

	it("點擊當下以本輪文字開啟系統分享，進行中停用，取消後不顯示結果", async () => {
		const { writeText } = setupUser();
		const share = stubShare();
		const endFirstShare = pendingShare(share);
		render(actions(ROUND_TEXT));
		const button = buttonNamed(text.shareText);

		fireEvent.click(button);

		// 不等待：iPhone 只接受在點擊處理結束前呼叫
		expect(share.mock.calls).toEqual([[{ text: ROUND_TEXT }]]);
		// 用 disabled 的話，按鈕上的焦點會掉到 body
		expect(button.disabled).toBe(false);
		expect(button.getAttribute("aria-disabled")).toBe("true");
		fireEvent.click(button);
		expect(share).toHaveBeenCalledTimes(1);

		await act(async () => endFirstShare("AbortError"));
		expect(button.getAttribute("aria-disabled")).toBe("false");
		expect(screen.getByRole("status").textContent).toBe("");
		expect(writeText).not.toHaveBeenCalled();

		const endSecondShare = pendingShare(share);
		fireEvent.click(button);
		await act(async () => endSecondShare());
		expect(share).toHaveBeenCalledTimes(2);
		expect(screen.getByRole("status").textContent).toBe("");
	});

	it("不支援系統分享時複製本輪文字並告知已複製", async () => {
		const { user, writeText } = setupUser();
		render(actions(ROUND_TEXT));

		await user.click(buttonNamed(text.shareText));

		await waitFor(() => expect(screen.getByRole("status").textContent).toBe(text.shareCopied));
		expect(writeText.mock.calls).toEqual([[ROUND_TEXT]]);
	});

	it("分享與複製皆失敗時建議改用匯出 JPG", async () => {
		const { user, writeText } = setupUser();
		stubShare().mockRejectedValue(new DOMException("", "NotAllowedError"));
		writeText.mockRejectedValue(new DOMException("", "NotAllowedError"));
		render(actions(ROUND_TEXT));

		await user.click(buttonNamed(text.shareText));

		await waitFor(() => expect(screen.getByRole("status").textContent).toBe(text.shareFailed));
		expect(buttonNamed(text.shareText).getAttribute("aria-disabled")).toBe("false");
	});

	it("本輪文字改變後不再顯示先前的複製結果", async () => {
		const { user, writeText } = setupUser();
		const view = render(actions(ROUND_TEXT));
		await user.click(buttonNamed(text.shareText));
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe(text.shareCopied));

		view.rerender(actions(NEXT_ROUND_TEXT));
		expect(screen.getByRole("status").textContent).toBe("");

		await user.click(buttonNamed(text.shareText));
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe(text.shareCopied));
		expect(writeText).toHaveBeenLastCalledWith(NEXT_ROUND_TEXT);
	});

	// 訊息沒有先清空的話，狀態區的文字前後相同，讀屏不會再播報一次
	it("再次複製時先清空先前的結果", async () => {
		const { user, writeText } = setupUser();
		render(actions(ROUND_TEXT));
		await user.click(buttonNamed(text.shareText));
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe(text.shareCopied));

		let finishWriting = () => {};
		writeText.mockImplementationOnce(() => new Promise<void>((resolve) => (finishWriting = resolve)));
		await user.click(buttonNamed(text.shareText));
		expect(screen.getByRole("status").textContent).toBe("");

		await act(async () => finishWriting());
		expect(screen.getByRole("status").textContent).toBe(text.shareCopied);
	});

	it("英文語系的分享按鈕與結果訊息為英文", async () => {
		setTestLocale("en");
		const { user, writeText } = setupUser();
		const { container } = render(actions("Round 1"));
		const shareName = en.matchmakerExport.shareText;

		await user.click(buttonNamed(shareName));
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe(en.matchmakerExport.shareCopied));
		expect(container.textContent ?? "").not.toMatch(CJK_PATTERN);

		writeText.mockRejectedValue(new DOMException("", "NotAllowedError"));
		await user.click(buttonNamed(shareName));
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe(en.matchmakerExport.shareFailed));
		expect(container.textContent ?? "").not.toMatch(CJK_PATTERN);
	});
});
