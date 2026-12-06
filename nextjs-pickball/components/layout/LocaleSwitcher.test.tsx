import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import { setTestLocale } from "@/tests/i18n-mock";

const { push, replace, usePathname } = vi.hoisted(() => ({
	push: vi.fn(),
	replace: vi.fn(),
	usePathname: vi.fn(() => "/quiz"),
}));

vi.mock("next/navigation", () => ({
	usePathname,
	useRouter: vi.fn(() => ({ push, replace })),
}));

import { LocaleSwitcher } from "./LocaleSwitcher";
import { NAV_ITEM_BASE, navItemTone } from "./navItemStyles";

beforeEach(() => {
	push.mockClear();
	replace.mockClear();
	usePathname.mockReturnValue("/quiz");
	window.history.pushState({}, "", "/");
});

describe("LocaleSwitcher", () => {
	it("中文語系的切換鈕指向英文版同一路徑且以英文書寫語言名稱", () => {
		setTestLocale("zh-TW");
		const { container } = render(<LocaleSwitcher solid />);

		const link = screen.getByRole("link", { name: "English" });
		expect(link.getAttribute("href")).toBe("/en/quiz");
		expect(link.getAttribute("hreflang")).toBe("en");
		expect(link.getAttribute("lang")).toBe("en");
		expect(link.hasAttribute("data-locale-switcher")).toBe(true);
		expect(link.hasAttribute("aria-current")).toBe(false);
		expect(link.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(1);

		const nameSpan = container.querySelector("span");
		const tokens = (nameSpan?.className ?? "").split(/\s+/);
		expect(tokens).toContain("sr-only");
		expect(tokens).toContain("lg:not-sr-only");
	});

	it("英文語系的切換鈕指向中文版同一路徑且以繁體中文書寫語言名稱", () => {
		setTestLocale("en");
		render(<LocaleSwitcher solid />);

		const link = screen.getByRole("link", { name: "繁體中文" });
		expect(link.getAttribute("href")).toBe("/quiz");
		expect(link.getAttribute("hreflang")).toBe("zh-TW");
		expect(link.getAttribute("lang")).toBe("zh-Hant");
	});

	it("操作切換鈕時以目前網址的查詢字串與錨點更新目標網址", () => {
		usePathname.mockReturnValue("/scoreboard");
		window.history.pushState({}, "", "/scoreboard?match=m1#top");

		const operations = [
			(el: HTMLElement) => fireEvent.pointerDown(el),
			(el: HTMLElement) => fireEvent.focus(el),
			(el: HTMLElement) => fireEvent.keyDown(el, { key: "Enter" }),
		];
		for (const operate of operations) {
			const { unmount } = render(<LocaleSwitcher solid />);
			const link = screen.getByRole("link", { name: "English" });
			expect(link.getAttribute("href")).toBe("/en/scoreboard");
			operate(link);
			expect(link.getAttribute("href")).toBe("/en/scoreboard?match=m1#top");
			unmount();
		}
	});

	// regression guard：現行實作即綠；英文語系的 window 路徑帶 /en 前綴，與 usePathname 不同。
	it("英文語系下操作切換鈕時以目前網址的查詢字串與錨點更新目標網址", () => {
		setTestLocale("en");
		usePathname.mockReturnValue("/scoreboard");
		window.history.pushState({}, "", "/en/scoreboard?match=m1#top");
		render(<LocaleSwitcher solid />);

		const link = screen.getByRole("link", { name: "繁體中文" });
		expect(link.getAttribute("href")).toBe("/scoreboard");
		fireEvent.pointerDown(link);
		expect(link.getAttribute("href")).toBe("/scoreboard?match=m1#top");
	});

	// regression guard：現行實作即綠；守的是換頁後不沿用前一頁的查詢字串。
	it("換頁後不沿用前一頁操作時算出的目標網址", () => {
		usePathname.mockReturnValue("/scoreboard");
		window.history.pushState({}, "", "/scoreboard?match=m1#top");
		const { rerender } = render(<LocaleSwitcher solid />);

		const link = screen.getByRole("link", { name: "English" });
		fireEvent.pointerDown(link);
		expect(link.getAttribute("href")).toBe("/en/scoreboard?match=m1#top");

		usePathname.mockReturnValue("/quiz");
		window.history.pushState({}, "", "/quiz");
		rerender(<LocaleSwitcher solid />);
		expect(screen.getByRole("link", { name: "English" }).getAttribute("href")).toBe("/en/quiz");
	});

	it("切換鈕是原生連結且不攔截點擊", () => {
		render(<LocaleSwitcher solid />);

		const link = screen.getByRole("link", { name: "English" });
		expect(fireEvent.click(link)).toBe(true);
		expect(push).not.toHaveBeenCalled();
		expect(replace).not.toHaveBeenCalled();
	});

	it("切換鈕共用導航項目的版面 class 且不帶 aria-current", () => {
		for (const solid of [true, false]) {
			const { unmount } = render(<LocaleSwitcher solid={solid} />);
			const link = screen.getByRole("link", { name: "English" });
			const tokens = link.className.split(/\s+/);
			for (const expected of ["inline-flex", "shrink-0", "items-center", "whitespace-nowrap"]) {
				expect(tokens).toContain(expected);
			}
			for (const token of NAV_ITEM_BASE.split(" ")) {
				expect(tokens).toContain(token);
			}
			for (const token of navItemTone(solid).split(" ")) {
				expect(tokens).toContain(token);
			}
			expect(link.hasAttribute("aria-current")).toBe(false);
			unmount();
		}
	});
});
