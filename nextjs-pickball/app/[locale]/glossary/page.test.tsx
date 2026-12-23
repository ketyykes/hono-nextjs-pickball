import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { ShotTermsSection } from "@/components/guide/ShotTermsSection";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import GlossaryPage, { generateMetadata } from "./page";

type TermKey = {
	[Key in keyof typeof zh.glossary]: (typeof zh.glossary)[Key] extends { name: string } ? Key : never;
}[keyof typeof zh.glossary];

const LOCALES = [
	["zh-TW", zh.glossary],
	["en", en.glossary],
] as const;

const termKey = (id: string) => id.replace(/-(\w)/g, (_match, letter: string) => letter.toUpperCase()) as TermKey;

describe("術語表頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("依分類列出每個術語的名稱與解釋，中文頁附英文", async () => {
		for (const [locale, text] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(await GlossaryPage({ params: Promise.resolve({ locale }) }));

			expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(text.heading);
			expect(screen.getByText(text.intro)).not.toBeNull();
			expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
				text.shotsTitle,
				text.servingTitle,
				text.courtTitle,
				text.scoringTitle,
			]);
			const sections = Array.from(container.querySelectorAll("section"), ({ id }) => id);
			const jumps = within(screen.getByRole("navigation", { name: text.jumpLabel })).getAllByRole("link");
			expect(jumps.map((link) => link.getAttribute("href"))).toEqual(sections.map((id) => `#${id}`));

			const terms = Array.from(container.querySelectorAll("section [id]"));
			// 翻譯檔裡的每個詞都要出現在頁面上，而且各一次
			const keys = Object.entries(text).flatMap(([key, value]) => (typeof value === "string" ? [] : [key]));
			expect(terms.map(({ id }) => termKey(id)).sort()).toEqual(keys.sort());
			for (const term of terms) {
				const key = termKey(term.id);
				expect(term.querySelector("dt")?.firstChild?.textContent, term.id).toBe(text[key].name);
				expect(term.querySelector("dd")?.textContent, term.id).toBe(text[key].text);
				const english = term.querySelector('[lang="en"]')?.textContent;
				expect(english, term.id).toBe(locale === "en" ? undefined : en.glossary[key].name);
			}
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("用站上其他頁面的說法也搜尋得到", async () => {
		const { container } = render(await GlossaryPage({ params: Promise.resolve({ locale: "zh-TW" }) }));
		for (const [query, id] of [
			["0-0-2", "zero-zero-two"],
			["雙彈跳", "two-bounce-rule"],
			["回合", "rally"],
			["讓球", "let"],
			["殺球", "smash"],
		]) {
			fireEvent.change(screen.getByRole("searchbox"), { target: { value: query } });
			expect(Array.from(container.querySelectorAll("section [id]"), (term) => term.id), query).toEqual([id]);
		}
	});

	it("頁面有自己的標題、描述與主要網址", async () => {
		for (const [locale, title, description, url] of [
			[
				"zh-TW",
				"匹克球術語表：中英對照與白話解釋 | 匹克球指南",
				zh.glossary.metaDescription,
				"https://nextjs-pickball.wedsatcoming.workers.dev/glossary",
			],
			[
				"en",
				"Pickleball Glossary: Terms in Plain English | Pickleball Guide",
				en.glossary.metaDescription,
				"https://nextjs-pickball.wedsatcoming.workers.dev/en/glossary",
			],
		] as const) {
			setTestLocale(locale);
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title).toBe(title);
			expect(metadata.description).toBe(description);
			expect(metadata.alternates?.canonical).toBe(url);
		}
	});

	it("首頁擊球術語段落有前往術語表的連結，列印時不顯示", () => {
		for (const [locale, text] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(<ShotTermsSection />);
			const links = container.querySelectorAll('a[href="/glossary"]');
			expect(links, locale).toHaveLength(1);
			expect(links[0].textContent, locale).toBe(text.entryLink);
			expect(links[0].closest('[data-print="hide"]'), locale).not.toBeNull();
			cleanup();
		}
	});
});
