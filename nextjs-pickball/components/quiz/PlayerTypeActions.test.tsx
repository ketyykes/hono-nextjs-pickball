import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { PlayerTypeActions } from "./PlayerTypeActions";

const zh = zhMessages.quiz.type;
const en = enMessages.quiz.type;

const ZH_TEXT = "分享文字第一行\n第二行";
const ZH_URL = `${window.location.origin}/quiz/type/dishwasher`;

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

function shareButton(name: string = zh.share): HTMLButtonElement {
	return screen.getByRole<HTMLButtonElement>("button", { name });
}

/** 分享進行中以 aria-disabled 標示；用 disabled 的話，按鈕上的焦點會掉到 body。 */
function isShareBusy(): boolean {
	const button = shareButton();
	expect(button.disabled).toBe(false);
	return button.getAttribute("aria-disabled") === "true";
}

function statusText(): string | null {
	return screen.getByRole("status").textContent;
}

describe("球友類型結果的分享", () => {
	afterEach(() => {
		Reflect.deleteProperty(navigator, "share");
		vi.restoreAllMocks();
	});

	it("支援系統分享時送出文字與結果頁網址", async () => {
		const share = stubShare();
		const { writeText } = setupUser();
		render(<PlayerTypeActions slug="dishwasher" text={ZH_TEXT} />);

		// 刻意用同步的 fireEvent 且不 await：iPhone 只允許在使用者點擊的同一個呼叫堆疊內叫出分享選單
		fireEvent.click(shareButton());
		expect(share.mock.calls).toEqual([[{ text: ZH_TEXT, url: ZH_URL }]]);
		expect(isShareBusy()).toBe(true);
		// 整顆按鈕變淡時焦點框會跟著變淡；disabled: 的樣式不會生效，不列入
		const fadingClasses = Array.from(shareButton().classList).filter((name) =>
			/^(?!disabled:)(?:[^:]+:)*opacity-/.test(name),
		);
		expect(fadingClasses).toEqual([]);
		// 進行中再按不會重複叫出分享選單
		fireEvent.click(shareButton());
		expect(share).toHaveBeenCalledOnce();

		await waitFor(() => expect(isShareBusy()).toBe(false));
		expect(writeText).not.toHaveBeenCalled();
		expect(statusText()).toBe("");
	});

	it("不支援系統分享時複製文字與網址並提示", async () => {
		const { user, writeText } = setupUser();
		render(<PlayerTypeActions slug="dishwasher" text={ZH_TEXT} />);

		await user.click(shareButton());

		await waitFor(() => expect(statusText()).toBe(zh.shareCopied));
		expect(writeText.mock.calls).toEqual([[`${ZH_TEXT}\n${ZH_URL}`]]);
		expect(isShareBusy()).toBe(false);
	});

	it("取消分享時不提示，無法複製時提示改用網址列", async () => {
		const share = stubShare();
		share.mockRejectedValue(new DOMException("", "AbortError"));
		const { user, writeText } = setupUser();
		render(<PlayerTypeActions slug="dishwasher" text={ZH_TEXT} />);

		await user.click(shareButton());
		await waitFor(() => expect(isShareBusy()).toBe(false));
		expect(share).toHaveBeenCalledOnce();
		expect(statusText()).toBe("");
		expect(writeText).not.toHaveBeenCalled();

		Reflect.deleteProperty(navigator, "share");
		writeText.mockRejectedValue(new DOMException("", "NotAllowedError"));
		await user.click(shareButton());
		await waitFor(() => expect(statusText()).toBe(zh.shareFailed));
	});

	it("英文語系下按鈕與提示為英文且網址帶語系前綴", async () => {
		setTestLocale("en");
		const { user, writeText } = setupUser();
		const { container } = render(<PlayerTypeActions slug="dishwasher" text="Line one" />);

		await user.click(shareButton(en.share));

		await waitFor(() => expect(statusText()).toBe(en.shareCopied));
		expect(writeText.mock.calls).toEqual([[`Line one\n${window.location.origin}/en/quiz/type/dishwasher`]]);
		expect(screen.getByRole("link", { name: en.takeQuiz }).getAttribute("href")).toBe("/quiz/type");
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});
});
