import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PlayHabitsSection } from "@/components/guide/PlayHabitsSection";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import OpenPlayPage, { generateMetadata } from "./page";

const LOCALES = [
	["zh-TW", zh],
	["en", en],
] as const;

/** 每個階段依序為 [錨點, 標題的 key, 各項的 [錨點, key]] */
const STAGES = [
	[
		"before",
		"beforeTitle",
		[
			["level", "askLevel"],
			["bring", "bring"],
			["mark-paddle", "markPaddle"],
			["know-basics", "knowBasics"],
		],
	],
	[
		"queue",
		"queueTitle",
		[
			["paddle-queue", "paddleQueue"],
			["four-off", "fourOff"],
			["winners-stay", "winnersStay"],
			["ask", "ask"],
		],
	],
	[
		"play",
		"playTitle",
		[
			["say-hi", "sayHi"],
			["call-score", "callScore"],
			["line-calls", "lineCalls"],
			["stray-ball", "strayBall"],
			["walk-past", "walkPast"],
			["mixed-levels", "mixedLevels"],
		],
	],
	[
		"after",
		"afterTitle",
		[
			["paddle-tap", "paddleTap"],
			["clear-court", "clearCourt"],
			["requeue", "requeue"],
		],
	],
] as const;

async function renderPage(locale: "zh-TW" | "en") {
	setTestLocale(locale);
	return render(await OpenPlayPage({ params: Promise.resolve({ locale }) }));
}

describe("第一次去臨打頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("依四個階段列出每一項做法", async () => {
		for (const [locale, { openPlay: text }] of LOCALES) {
			const { container } = await renderPage(locale);

			expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(text.heading);
			// 分清楚哪些是習慣、哪些照規則
			expect(screen.getByText(text.intro)).not.toBeNull();
			const jumps = within(screen.getByRole("navigation", { name: text.jumpLabel })).getAllByRole("link");
			expect(jumps.map((link) => [link.getAttribute("href"), link.textContent])).toEqual(
				STAGES.map(([id, title]) => [`#${id}`, text[title]]),
			);

			const sections = Array.from(container.querySelectorAll("section"));
			expect(sections.map(({ id }) => id)).toEqual(STAGES.map(([id]) => id));
			for (const [index, [, title, items]] of STAGES.entries()) {
				const section = sections[index];
				expect(section.querySelector("h2")?.textContent).toBe(text[title]);
				const entries = Array.from(section.querySelectorAll("dl > div"), (entry) => [
					entry.id,
					entry.querySelector("dt")?.textContent,
					entry.querySelector("dd")?.textContent,
				]);
				expect(entries).toEqual(items.map(([id, key]) => [id, text[key].name, text[key].text]));
			}
			expect(within(sections[1]).getByText(text.queueIntro)).not.toBeNull();
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("頁尾連到速查表、報分練習、常見爭議與賓果", async () => {
		for (const [locale, { cheatsheet, quiz, rulings, bingo }] of LOCALES) {
			const { container } = await renderPage(locale);
			const links = Array.from(container.querySelectorAll('a[href^="/"]'));
			expect(links.map((link) => [link.getAttribute("href"), link.textContent])).toEqual([
				["/cheatsheet", cheatsheet.entryLink],
				["/quiz/score-call", quiz.scoreCall.entryLink],
				["/rulings", rulings.entryLink],
				["/bingo", bingo.entryLink],
			]);
			cleanup();
		}
	});

	it("頁面有自己的標題、描述與主要網址", async () => {
		for (const [locale, title, description, url] of [
			[
				"zh-TW",
				"第一次去匹克球臨打：排隊、輪替與球場禮儀 | 匹克球指南",
				zh.openPlay.metaDescription,
				"https://nextjs-pickball.wedsatcoming.workers.dev/open-play",
			],
			[
				"en",
				"Your First Pickleball Open Play: Paddle Queues, Rotation, and Etiquette | Pickleball Guide",
				en.openPlay.metaDescription,
				"https://nextjs-pickball.wedsatcoming.workers.dev/en/open-play",
			],
		] as const) {
			setTestLocale(locale);
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title).toBe(title);
			expect(metadata.description).toBe(description);
			expect(metadata.alternates?.canonical).toBe(url);
		}
	});

	it("首頁好習慣段落有前往這一頁的連結，列印時不顯示", () => {
		for (const [locale, { openPlay: text }] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(<PlayHabitsSection />);
			const links = container.querySelectorAll('a[href="/open-play"]');
			expect(links, locale).toHaveLength(1);
			expect(links[0].textContent, locale).toBe(text.entryLink);
			expect(links[0].closest('[data-print="hide"]'), locale).not.toBeNull();
			cleanup();
		}
	});
});
