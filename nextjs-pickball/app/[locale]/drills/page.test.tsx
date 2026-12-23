import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { PlayHabitsSection } from "@/components/guide/PlayHabitsSection";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import DrillsPage, { generateMetadata } from "./page";

const LOCALES = [
	["zh-TW", zh.drills],
	["en", en.drills],
] as const;

/** 每組依序列出 [錨點, 翻譯檔的 key, 分鐘數] */
const PLANS = [
	[
		["wall-rally", "wallRally", 10],
		["deep-serve", "deepServe", 10],
		["solo-drop", "soloDrop", 10],
	],
	[
		["straight-dink", "straightDink", 5],
		["soft-volley", "softVolley", 5],
		["third-drop", "thirdDrop", 10],
		["half-court", "halfCourt", 10],
	],
	[
		["dink-game", "dinkGame", 10],
		["first-three", "firstThree", 20],
	],
] as const;

const textsOf = (root: Element, selector: string) =>
	Array.from(root.querySelectorAll(selector), (element) => element.textContent);

describe("練習菜單頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("依人數列出三份三十分鐘的練習菜單", async () => {
		for (const [locale, text] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(await DrillsPage({ params: Promise.resolve({ locale }) }));

			expect(textsOf(container, "h1")).toEqual([text.heading]);
			expect(textsOf(container, "h2")).toEqual([text.soloTitle, text.pairTitle, text.groupTitle]);
			expect(screen.getByText(text.intro)).not.toBeNull();

			const sections = Array.from(container.querySelectorAll("section"));
			expect(sections).toHaveLength(PLANS.length);
			const jumps = within(screen.getByRole("navigation", { name: text.jumpLabel })).getAllByRole("link");
			expect(jumps.map((link) => link.getAttribute("href"))).toEqual(sections.map(({ id }) => `#${id}`));

			for (const [index, plan] of PLANS.entries()) {
				const section = sections[index];
				expect(within(section).getByText(text.total.replace("{count}", "30"))).not.toBeNull();
				const articles = Array.from(section.querySelectorAll("article"));
				expect(articles.map(({ id }) => id)).toEqual(plan.map(([id]) => id));
				for (const [position, [id, key, minutes]] of plan.entries()) {
					const article = articles[position];
					const drill = text[key];
					expect(textsOf(article, "h3"), id).toEqual([drill.name]);
					expect(textsOf(article, "p"), id).toEqual([text.minutes.replace("{count}", String(minutes)), drill.focus]);
					expect(textsOf(article, "dt"), id).toEqual([
						text.setupLabel,
						text.howLabel,
						text.targetLabel,
						text.harderLabel,
					]);
					expect(textsOf(article, "dd"), id).toEqual([drill.setup, drill.how, drill.target, drill.harder]);
				}
			}
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("頁面有自己的標題、描述與主要網址", async () => {
		for (const [locale, title, description, url] of [
			[
				"zh-TW",
				"匹克球練習菜單：一個人、兩個人、四個人都能練 | 匹克球指南",
				zh.drills.metaDescription,
				"https://nextjs-pickball.wedsatcoming.workers.dev/drills",
			],
			[
				"en",
				"Pickleball Practice Plans for One, Two, or Four Players | Pickleball Guide",
				en.drills.metaDescription,
				"https://nextjs-pickball.wedsatcoming.workers.dev/en/drills",
			],
		] as const) {
			setTestLocale(locale);
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title).toBe(title);
			expect(metadata.description).toBe(description);
			expect(metadata.alternates?.canonical).toBe(url);
		}
	});

	it("首頁好習慣段落有前往練習菜單的連結，列印時不顯示", () => {
		for (const [locale, text] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(<PlayHabitsSection />);
			const links = container.querySelectorAll('a[href="/drills"]');
			expect(links, locale).toHaveLength(1);
			expect(links[0].textContent, locale).toBe(text.entryLink);
			expect(links[0].closest('[data-print="hide"]'), locale).not.toBeNull();
			cleanup();
		}
	});
});
