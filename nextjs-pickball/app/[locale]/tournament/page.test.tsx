import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import TournamentPage, { generateMetadata } from "./page";

const LOCALES = [
	{
		locale: "zh-TW",
		text: zh.tournament,
		print: zh.rotation.print,
		title: "匹克球比賽賽程表：循環賽與單淘汰 | 匹克球指南",
		url: "https://nextjs-pickball.wedsatcoming.workers.dev/tournament",
		roundRobin: ["3 隊：共 3 場，每隊打 2 場", "8 隊：共 28 場，每隊打 7 場"],
		knockout: ["4 隊：共 3 場，分 2 輪", "16 隊：共 15 場，分 4 輪"],
	},
	{
		locale: "en",
		text: en.tournament,
		print: en.rotation.print,
		title: "Pickleball Tournament Schedules: Round Robin and Brackets | Pickleball Guide",
		url: "https://nextjs-pickball.wedsatcoming.workers.dev/en/tournament",
		roundRobin: ["3 teams: 3 matches, 2 per team", "8 teams: 28 matches, 7 per team"],
		knockout: ["4 teams: 3 matches in 2 rounds", "16 teams: 15 matches in 4 rounds"],
	},
] as const;

async function renderPage(locale: "zh-TW" | "en") {
	setTestLocale(locale);
	return render(await TournamentPage({ params: Promise.resolve({ locale }) }));
}

function summaries(container: HTMLElement, section: string): (string | null)[] {
	return Array.from(container.querySelectorAll(`#${section} summary`), (summary) => summary.textContent);
}

/** 一張表的每一輪：[輪次標題, …各行文字]，不含只在列印時出現的手寫欄位 */
function roundsOf(container: HTMLElement, section: string, index: number): (string | null)[][] {
	const table = container.querySelectorAll(`#${section} details`)[index].cloneNode(true) as HTMLElement;
	for (const blank of table.querySelectorAll('[aria-hidden="true"]')) blank.remove();
	return Array.from(table.querySelectorAll("[data-round]"), (round) =>
		Array.from(round.querySelectorAll("p"), (line) => line.textContent),
	);
}

describe("比賽賽程表頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("依賽制列出全部賽程表並可由頁首前往", async () => {
		for (const { locale, text, print, roundRobin, knockout } of LOCALES) {
			const { container } = await renderPage(locale);

			expect(screen.getAllByRole("main"), locale).toHaveLength(1);
			expect(screen.getAllByRole("heading", { level: 1 }).map((heading) => heading.textContent)).toEqual([text.heading]);
			expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent), locale).toEqual([
				text.roundRobin,
				text.knockout,
			]);
			for (const sentence of [text.intro, text.roundRobinIntro, text.knockoutIntro]) {
				expect(screen.getByText(sentence), locale).not.toBeNull();
			}
			const jumpLinks = within(screen.getByRole("navigation", { name: text.jumpLabel })).getAllByRole("link");
			expect(jumpLinks.map((link) => link.getAttribute("href")), locale).toEqual(["#round-robin", "#knockout"]);
			for (const link of jumpLinks) {
				const target = container.querySelector(link.getAttribute("href")!)!;
				expect(target.querySelector("h2")?.textContent, locale).toBe(link.textContent);
			}

			expect(Array.from(container.querySelectorAll("details")).some((element) => element.open), locale).toBe(false);
			const roundRobinTitles = summaries(container, "round-robin");
			expect(roundRobinTitles, locale).toHaveLength(6);
			expect([roundRobinTitles[0], roundRobinTitles[5]]).toEqual(roundRobin);
			const knockoutTitles = summaries(container, "knockout");
			expect(knockoutTitles, locale).toHaveLength(13);
			expect([knockoutTitles[0], knockoutTitles[12]]).toEqual(knockout);

			expect(screen.getByRole("button", { name: print })).not.toBeNull();
			expect(screen.getByRole("link", { name: text.nextStepLink }).getAttribute("href"), locale).toBe("/rotation");
			cleanup();
		}
	});

	it("頁首可以估算要打多久，列印時不顯示", async () => {
		for (const { locale } of LOCALES) {
			const { container } = await renderPage(locale);
			const { title } = (locale === "en" ? en : zh).tournamentDuration;
			const estimator = screen.getByRole("group", { name: title });
			expect(within(estimator).getAllByRole("combobox"), locale).toHaveLength(4);
			expect(estimator.closest('[data-print="hide"]'), locale).not.toBeNull();
			const isBeforeTables =
				estimator.compareDocumentPosition(container.querySelector("#round-robin")!) & Node.DOCUMENT_POSITION_FOLLOWING;
			expect(isBeforeTables, locale).toBeTruthy();
			cleanup();
		}
	});

	it("寫出每一輪的對戰、輪空與晉級來源", async () => {
		const { container } = await renderPage("zh-TW");

		expect(roundsOf(container, "round-robin", 2)).toEqual([
			["第 1 輪", "2 對 5", "3 對 4", "輪空：1"],
			["第 2 輪", "1 對 5", "2 對 3", "輪空：4"],
			["第 3 輪", "1 對 4", "3 對 5", "輪空：2"],
			["第 4 輪", "1 對 3", "2 對 4", "輪空：5"],
			["第 5 輪", "1 對 2", "4 對 5", "輪空：3"],
		]);
		expect(roundsOf(container, "knockout", 1)).toEqual([
			["八強賽", "第 1 場", "4 號", "5 號"],
			["四強賽", "第 2 場", "1 號", "第 1 場勝者", "第 3 場", "2 號", "3 號"],
			["決賽", "第 4 場", "第 2 場勝者", "第 3 場勝者"],
		]);
		expect(roundsOf(container, "knockout", 12).map(([title]) => title)).toEqual(["十六強賽", "八強賽", "四強賽", "決賽"]);
		// 首輪輪空的隊伍寫在表的上方；沒有輪空時不寫
		const byes = Array.from(container.querySelectorAll("#knockout details"), (table) =>
			table.querySelector("[data-byes]")?.textContent,
		);
		expect([byes[1], byes[8], byes[11]]).toEqual(["第一輪輪空：1、2、3", "第一輪輪空：1、2、3、4", "第一輪輪空：1"]);
		expect([byes[0], byes[4], byes[12]]).toEqual([undefined, undefined, undefined]);
		// 每一輪的清單以輪次為名稱，讀屏才分得出輪次
		expect(within(container.querySelectorAll<HTMLElement>("#knockout details")[1]).getAllByRole("list", { hidden: true, name: "四強賽" })).toHaveLength(1);
		// 手寫欄位：名次表與隊名格線每隊一格；比分空格在循環賽每場一個，在單淘汰每一方一個
		const [roundRobinTable, knockoutTable] = [
			container.querySelectorAll("#round-robin details")[2],
			container.querySelectorAll("#knockout details")[1],
		];
		expect(roundRobinTable.querySelectorAll('[data-print="tournament-standings"] tbody tr')).toHaveLength(5);
		expect(roundRobinTable.querySelectorAll('[data-print="tournament-score"]')).toHaveLength(10);
		expect(knockoutTable.querySelectorAll('[data-print="rotation-names"] > li')).toHaveLength(5);
		expect(knockoutTable.querySelectorAll('[data-print="tournament-score"]')).toHaveLength(8);
	});

	it("英文賽程表不含中日韓字元", async () => {
		const { container } = await renderPage("en");

		const labels = Array.from(container.querySelectorAll("[aria-label]"), (element) => element.getAttribute("aria-label"));
		expect(labels.length).toBeGreaterThan(0);
		expect([container.textContent, ...labels].join(" ")).not.toMatch(CJK_PATTERN);
		expect(roundsOf(container, "knockout", 1)[1]).toEqual([
			"Semifinals",
			"Match 2",
			"Team 1",
			"Winner of match 1",
			"Match 3",
			"Team 2",
			"Team 3",
		]);
	});

	it("賽程表的標題、描述與主要網址依語系產生且開放索引", async () => {
		for (const { locale, text, title, url } of LOCALES) {
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title, locale).toBe(title);
			expect(metadata.description, locale).toBe(text.metaDescription);
			expect(metadata.alternates, locale).toEqual({ canonical: url });
			expect("robots" in metadata, locale).toBe(false);
		}
	});
});
