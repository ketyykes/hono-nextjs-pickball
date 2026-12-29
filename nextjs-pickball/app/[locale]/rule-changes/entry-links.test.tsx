import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { FoulsSection } from "@/components/guide/FoulsSection";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import CheatsheetPage from "../cheatsheet/page";

describe("規則變更頁的入口", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("首頁犯規段落與速查表各有一個前往規則變更頁的連結，列印時不顯示", async () => {
		for (const [locale, text] of [
			["zh-TW", zh.ruleChanges],
			["en", en.ruleChanges],
		] as const) {
			setTestLocale(locale);
			const pages = {
				fouls: <FoulsSection />,
				cheatsheet: await CheatsheetPage({ params: Promise.resolve({ locale }) }),
			};
			for (const [name, page] of Object.entries(pages)) {
				const { container } = render(page);
				const links = container.querySelectorAll('a[href="/rule-changes"]');
				expect(links, `${locale} ${name}`).toHaveLength(1);
				expect(links[0].textContent, `${locale} ${name}`).toBe(text.entryLink);
				expect(links[0].closest('[data-print="hide"]'), `${locale} ${name}`).not.toBeNull();
				cleanup();
			}
		}
	});
});
