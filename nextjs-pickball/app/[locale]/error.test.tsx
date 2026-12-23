import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import PageError from "./error";

function renderError(retry: () => void = vi.fn()): HTMLElement {
	// 元件型別刻意沒有宣告 error，這裡照 Next 實際傳入的內容給
	const props = { error: new Error("secret detail"), unstable_retry: retry };
	render(<PageError {...props} />);
	return screen.getByRole("main");
}

describe("頁面錯誤頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("錯誤頁以中文顯示說明、重試與回首頁，不顯示錯誤內容", () => {
		const main = renderError();

		const headings = within(main).getAllByRole("heading", { level: 1 });
		expect(headings.map((heading) => heading.textContent)).toEqual(["這個頁面出了點問題"]);
		expect(within(main).getByText(zhTW.errorPage.description)).not.toBeNull();
		expect(within(main).getByRole("button", { name: zhTW.errorPage.retry })).not.toBeNull();
		expect(within(main).getByRole("link", { name: zhTW.errorPage.backHome }).getAttribute("href")).toBe("/");
		expect(main.textContent).not.toContain("secret detail");
	});

	it("按重試會重新取得並繪製這一頁", () => {
		const retry = vi.fn();
		renderError(retry);

		fireEvent.click(screen.getByRole("button", { name: zhTW.errorPage.retry }));

		expect(retry).toHaveBeenCalledTimes(1);
	});

	it("英文語系的錯誤頁為英文，回首頁連結帶 /en", () => {
		setTestLocale("en");
		const main = renderError();

		expect(within(main).getByRole("heading", { level: 1 }).textContent).toBe(en.errorPage.title);
		expect(within(main).getByText(en.errorPage.description)).not.toBeNull();
		expect(within(main).getByRole("button", { name: en.errorPage.retry })).not.toBeNull();
		expect(within(main).getByRole("link", { name: en.errorPage.backHome }).getAttribute("href")).toBe("/en");
		expect(main.textContent).not.toMatch(CJK_PATTERN);
	});
});
