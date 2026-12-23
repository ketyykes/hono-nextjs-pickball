import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { DailyResultSummary } from "./DailyResultSummary";

const zh = zhMessages.quiz.daily;
const en = enMessages.quiz.daily;

const ANSWERS = [true, true, false, true, true];
// 寫死完整內容；\u3000 為全形空格
const ZH_TEXT = "匹克球每日挑戰 #42\u30004/5\u3000連續 7 天\n■■□■■";
const ZH_URL = `${window.location.origin}/quiz/daily`;

type ShareFn = (data: ShareData) => Promise<void>;

// happy-dom 的 navigator 沒有 share，設定後即代表瀏覽器支援系統分享
function stubShare() {
	const share = vi.fn<ShareFn>().mockResolvedValue(undefined);
	Object.defineProperty(navigator, "share", { configurable: true, value: share });
	return share;
}

// userEvent.setup() 會換掉 clipboard，所以監看一律在它之後建立
function setupUser() {
	const user = userEvent.setup();
	const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
	return { user, writeText };
}

function renderSummary() {
	return render(<DailyResultSummary challengeNumber={42} answers={ANSWERS} streak={7} bestStreak={12} />);
}

function shareButton(name: string = zh.share): HTMLButtonElement {
	return screen.getByRole<HTMLButtonElement>("button", { name });
}

/** 分享進行中以 aria-disabled 標示；用 disabled 的話，按鈕上的焦點會掉到 body。 */
function isShareBusy(): boolean {
	const button = shareButton();
	expect(button.disabled).toBe(false);
	return button.getAttribute("aria-disabled") === "true";
}

/** 畫面上供手動複製的分享內容（方格那一段）。 */
function visibleShareContent(): string | null {
	return screen.getByText((content) => content.includes("■■□■■")).textContent;
}

describe("每日挑戰的成績摘要", () => {
	afterEach(() => {
		Reflect.deleteProperty(navigator, "share");
		vi.restoreAllMocks();
	});

	it("支援系統分享時送出編號、分數、連續天數、方格與網址", async () => {
		const share = stubShare();
		const { writeText } = setupUser();
		renderSummary();

		// 刻意用同步的 fireEvent 且不 await：iPhone 只允許在使用者點擊的同一個呼叫堆疊內叫出分享選單
		fireEvent.click(shareButton());
		expect(share.mock.calls).toEqual([[{ text: ZH_TEXT, url: ZH_URL }]]);
		expect(isShareBusy()).toBe(true);
		// 進行中再按不會重複叫出分享選單
		fireEvent.click(shareButton());
		expect(share).toHaveBeenCalledOnce();

		await waitFor(() => expect(isShareBusy()).toBe(false));
		expect(writeText).not.toHaveBeenCalled();
		expect(screen.getByRole("status").textContent).toBe("");
		expect(visibleShareContent()).toBe(`${ZH_TEXT}\n${ZH_URL}`);
	});

	it("不支援系統分享時複製成績並提示已複製", async () => {
		const { user, writeText } = setupUser();
		renderSummary();

		await user.click(shareButton());

		await waitFor(() => expect(screen.getByRole("status").textContent).toBe(zh.shareCopied));
		expect(writeText.mock.calls).toEqual([[`${ZH_TEXT}\n${ZH_URL}`]]);
		expect(isShareBusy()).toBe(false);
	});

	it("取消分享時不提示，無法複製時提示手動複製", async () => {
		const share = stubShare();
		share.mockRejectedValue(new DOMException("", "AbortError"));
		const { user, writeText } = setupUser();
		renderSummary();

		await user.click(shareButton());
		await waitFor(() => expect(isShareBusy()).toBe(false));
		expect(share).toHaveBeenCalledOnce();
		expect(screen.getByRole("status").textContent).toBe("");
		expect(writeText).not.toHaveBeenCalled();

		Reflect.deleteProperty(navigator, "share");
		writeText.mockRejectedValue(new DOMException("", "NotAllowedError"));
		await user.click(shareButton());
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe(zh.shareFailed));
		expect(visibleShareContent()).toBe(`${ZH_TEXT}\n${ZH_URL}`);
	});

	it("英文語系下成績與分享內容為英文且單複數正確", async () => {
		setTestLocale("en");
		const share = stubShare();
		const { user } = setupUser();
		const { container } = render(
			<DailyResultSummary challengeNumber={42} answers={ANSWERS} streak={1} bestStreak={7} />,
		);

		expect(screen.getByText("Current streak: 1 day · Best: 7 days")).toBeTruthy();
		expect(
			screen.getByText(
				"You've finished #42. New questions arrive every midnight, Taipei time. Reload the page after that to play.",
			),
		).toBeTruthy();
		await user.click(shareButton(en.share));

		expect(share.mock.calls).toEqual([
			[
				{
					text: "Pickleball Daily Challenge #42 4/5 · 1-day streak\n■■□■■",
					url: `${window.location.origin}/en/quiz/daily`,
				},
			],
		]);
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});
});
