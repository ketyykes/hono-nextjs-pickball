import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import HomePage from "./page";

function isBefore(first: Node, second: Node): boolean {
	return (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

describe("首頁的規則速查表入口", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("首頁在球場段落之前提供速查表連結，列印時不顯示", async () => {
		const cases = [
			{ locale: "zh-TW", part01: zh.guide.part01Title, name: "規則速查表：上場前快速複習，可以印成一張" },
			{ locale: "en", part01: en.guide.part01Title, name: "Rules cheat sheet: a quick review that prints on one page" },
		] as const;
		for (const { locale, part01, name } of cases) {
			setTestLocale(locale);
			const { container } = render(await HomePage({ params: Promise.resolve({ locale }) }));

			const links = Array.from(container.querySelectorAll('a[href="/cheatsheet"]'));
			expect(links.map((link) => link.textContent), locale).toEqual([name]);
			expect(links[0].closest('[data-print="hide"]'), locale).not.toBeNull();
			expect(isBefore(screen.getByRole("heading", { level: 2, name: part01 }), links[0]), locale).toBe(true);
			expect(isBefore(links[0], container.querySelector("#court")!), locale).toBe(true);
			cleanup();
		}
	});
});
