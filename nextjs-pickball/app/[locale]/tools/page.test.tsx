import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PUBLIC_PATHS } from "@/i18n/seo";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import HomePage from "../page";
import ToolsPage, { generateMetadata } from "./page";

const LOCALES = [
	["zh-TW", zh.tools],
	["en", en.tools],
] as const;

/** 每組依序列出 [網址, 翻譯檔的 key] */
const GROUPS = [
	[
		"playDayTitle",
		[
			["/signup-post", "signupPost"],
			["/matchmaker", "matchmaker"],
			["/rotation", "rotation"],
			["/king-of-the-court", "kingCourt"],
			["/scoreboard", "scoreboard"],
			["/court-setup", "courtSetup"],
			["/court-sign", "courtSign"],
			["/bingo", "bingo"],
		],
	],
	[
		"tournamentTitle",
		[
			["/tournament", "schedules"],
			["/tournament/draw", "teamDraw"],
			["/team-names", "teamNames"],
			["/award", "award"],
		],
	],
	[
		"rulesTitle",
		[
			["/cheatsheet", "cheatsheet"],
			["/rulings", "rulings"],
			["/rule-changes", "ruleChanges"],
			["/glossary", "glossary"],
		],
	],
	[
		"beginnerTitle",
		[
			["/faq", "faq"],
			["/open-play", "openPlay"],
			["/from-other-sports", "racketSwitch"],
			["/paddle-size", "paddleSize"],
			["/tour", "tour"],
		],
	],
	[
		"practiceTitle",
		[
			["/warmup", "warmup"],
			["/drills", "drills"],
			["/quiz/score-call", "scoreCall"],
			["/quiz", "quiz"],
			["/quiz/daily", "daily"],
			["/quiz/type", "playerType"],
		],
	],
] as const;

async function renderTools(locale: "zh-TW" | "en") {
	setTestLocale(locale);
	return render(await ToolsPage({ params: Promise.resolve({ locale }) }));
}

function isBefore(first: Node, second: Node): boolean {
	return (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

describe("工具總覽頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("依分類列出每一項工具的名稱、說明與連結", async () => {
		for (const [locale, text] of LOCALES) {
			const { container } = await renderTools(locale);

			expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(text.heading);
			expect(screen.getByText(text.intro)).not.toBeNull();
			const sections = Array.from(container.querySelectorAll("section"));
			expect(sections).toHaveLength(GROUPS.length);
			for (const [index, [titleKey, tools]] of GROUPS.entries()) {
				expect(sections[index].querySelector("h2")?.textContent).toBe(text[titleKey]);
				const links = Array.from(sections[index].querySelectorAll("a"));
				// 名稱與說明之間要有空白，讀屏才不會黏在一起
				expect(links.map((link) => [link.getAttribute("href"), link.textContent])).toEqual(
					tools.map(([href, key]) => [href, `${text[key].name} ${text[key].text}`]),
				);
			}
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("頁首的分類連結依序指向每一個分類", async () => {
		for (const [locale, text] of LOCALES) {
			const { container } = await renderTools(locale);
			const jumps = within(screen.getByRole("navigation", { name: text.jumpLabel })).getAllByRole("link");
			const sections = Array.from(container.querySelectorAll("section"));
			expect(jumps.map((link) => [link.getAttribute("href"), link.textContent])).toEqual(
				sections.map((section) => [`#${section.id}`, section.querySelector("h2")?.textContent]),
			);
			expect(new Set(sections.map((section) => section.id)).size).toBe(GROUPS.length);
			cleanup();
		}
	});

	it("每個公開頁都列在總覽，例外只有首頁、本頁、類型結果與對戰分配子頁", async () => {
		const { container } = await renderTools("zh-TW");
		const listed = Array.from(container.querySelectorAll("section a"), (link) => link.getAttribute("href"));
		const expected = PUBLIC_PATHS.filter(
			(path) => path !== "/" && path !== "/tools" && !/^\/(quiz\/type|matchmaker)\//.test(path),
		);
		expect([...listed].sort()).toEqual([...expected].sort());
	});

	it("頁面有自己的標題、描述與主要網址", async () => {
		for (const [locale, title, description, url] of [
			[
				"zh-TW",
				"匹克球工具與教學總覽 | 匹克球指南",
				zh.tools.metaDescription,
				"https://nextjs-pickball.wedsatcoming.workers.dev/tools",
			],
			[
				"en",
				"Pickleball Tools and Guides | Pickleball Guide",
				en.tools.metaDescription,
				"https://nextjs-pickball.wedsatcoming.workers.dev/en/tools",
			],
		] as const) {
			setTestLocale(locale);
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title).toBe(title);
			expect(metadata.description).toBe(description);
			expect(metadata.alternates?.canonical).toBe(url);
		}
	});

	it("首頁在球場段落之前有前往總覽的連結，列印時不顯示", async () => {
		for (const [locale, text] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(await HomePage({ params: Promise.resolve({ locale }) }));
			const court = container.querySelector("#court")!;
			const links = Array.from(container.querySelectorAll('a[href="/tools"]')).filter((link) => isBefore(link, court));
			expect(links.map((link) => link.textContent), locale).toEqual([text.entryLink]);
			expect(links[0].closest('[data-print="hide"]'), locale).not.toBeNull();
			cleanup();
		}
	});
});
