import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Children, type ReactElement, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";

vi.mock("./globals.css", () => ({}));
vi.mock("./fonts", () => ({}));

import GlobalError from "./global-error";
import copies from "./global-error-messages.json";

type HtmlElement = ReactElement<{
	lang: string;
	children: ReactElement<{ children: ReactNode }>;
}>;

/** 只渲染 body 的子元素：把 html 放進測試容器會產生巢狀文件的警告 */
function renderGlobalError(retry: () => void = vi.fn()) {
	const html = GlobalError({ unstable_retry: retry }) as HtmlElement;
	const view = render(<>{Children.toArray(html.props.children.props.children)}</>);
	return { html, ...view };
}

describe("全站錯誤頁", () => {
	afterEach(cleanup);

	it("全站錯誤頁是完整文件且中英文並列", () => {
		const { html, container } = renderGlobalError();

		expect(html.type).toBe("html");
		expect(html.props.lang).toBe("zh-Hant");
		expect(html.props.children.type).toBe("body");
		expect(document.title).toBe("這個頁面出了點問題 | Something went wrong");
		const sections = Array.from(container.querySelectorAll("main > section"));
		expect(sections.map((section) => section.getAttribute("lang"))).toEqual(["zh-Hant", "en"]);
		expect(screen.getAllByRole("heading", { level: 1 }).map((item) => item.textContent)).toEqual([
			zhTW.errorPage.title,
		]);
		expect(screen.getAllByRole("heading", { level: 2 }).map((item) => item.textContent)).toEqual([
			en.errorPage.title,
		]);
	});

	it("兩個語系都有可用的重試與首頁連結", () => {
		const retry = vi.fn();
		renderGlobalError(retry);

		fireEvent.click(screen.getByRole("button", { name: zhTW.errorPage.retry }));
		fireEvent.click(screen.getByRole("button", { name: en.errorPage.retry }));

		expect(retry).toHaveBeenCalledTimes(2);
		expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/", "/en"]);
	});

	it("全站錯誤頁的文案與翻譯檔相同，且不匯入整份翻譯檔", () => {
		expect(copies).toEqual({ "zh-TW": zhTW.errorPage, en: en.errorPage });

		// 這個元件隨每一頁送出，匯入整份翻譯檔會讓每一頁都多背兩份翻譯
		const source = readFileSync(join(process.cwd(), "app", "global-error.tsx"), "utf-8");
		expect(source).not.toContain("@/messages/");
	});
});
