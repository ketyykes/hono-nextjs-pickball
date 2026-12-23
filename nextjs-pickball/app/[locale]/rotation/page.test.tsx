import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { ROTATION_TABLES } from "@/data/rotation/tables";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import RotationPage, { generateMetadata } from "./page";

const PLAYER_COUNTS = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
const LOCALES = [
	{
		locale: "zh-TW",
		text: zh.rotation,
		title: "匹克球雙打輪轉表：5～16 人輪流換搭檔 | 匹克球指南",
		url: "https://nextjs-pickball.wedsatcoming.workers.dev/rotation",
		players: "8 人",
		tables: ["1 面場地：共 8 輪，每人上場 4 場", "2 面場地：共 7 輪，每人上場 7 場"],
	},
	{
		locale: "en",
		text: en.rotation,
		title: "Pickleball Round-Robin Tables for 5–16 Players | Pickleball Guide",
		url: "https://nextjs-pickball.wedsatcoming.workers.dev/en/rotation",
		players: "8 players",
		tables: ["1 court: 8 rounds, 4 games each", "2 courts: 7 rounds, 7 games each"],
	},
] as const;

async function renderPage(locale: "zh-TW" | "en") {
	setTestLocale(locale);
	return render(await RotationPage({ params: Promise.resolve({ locale }) }));
}

/** 某人數第 index 張表的內容（收合時內容仍在 DOM） */
function table(container: HTMLElement, players: number, index: number): HTMLDetailsElement {
	return container.querySelectorAll<HTMLDetailsElement>(`#p${players} details`)[index];
}

describe("雙打輪轉表頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("依人數列出全部輪轉表並可由頁首前往", async () => {
		for (const { locale, text, players, tables } of LOCALES) {
			const { container } = await renderPage(locale);

			expect(screen.getAllByRole("main"), locale).toHaveLength(1);
			expect(screen.getAllByRole("heading", { level: 1 }).map((heading) => heading.textContent)).toEqual([text.heading]);
			const titles = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
			expect(titles, locale).toEqual(PLAYER_COUNTS.map((count) => text.players.replace("{players}", String(count))));
			expect(titles[3]).toBe(players);

			const jumpLinks = within(screen.getByRole("navigation", { name: text.jumpLabel })).getAllByRole("link");
			expect(jumpLinks.map((link) => link.getAttribute("href")), locale).toEqual(PLAYER_COUNTS.map((count) => `#p${count}`));
			for (const link of jumpLinks) {
				const target = container.querySelector(link.getAttribute("href")!)!;
				expect(target.querySelector("h2")?.textContent, locale).toBe(link.textContent);
			}

			const details = Array.from(container.querySelectorAll("details"));
			expect(details, locale).toHaveLength(15);
			expect(details.some((element) => element.open), locale).toBe(false);
			expect(
				Array.from(container.querySelectorAll("#p8 summary"), (summary) => summary.textContent),
				locale,
			).toEqual(tables);

			expect(screen.getByRole("button", { name: text.print })).not.toBeNull();
			expect(screen.getByRole("link", { name: text.nextStepLink }).getAttribute("href"), locale).toBe("/matchmaker");
			cleanup();
		}
	});

	it("每一輪寫出各場地的對戰與休息者", async () => {
		const { container } = await renderPage("zh-TW");

		const lines = (element: Element) => Array.from(element.querySelectorAll("p"), (line) => line.textContent);
		const [firstRound] = table(container, 5, 0).querySelectorAll('[data-print="rotation-rounds"] > li');
		expect(lines(firstRound)).toEqual(["第 1 輪", "場地 1：1、2 對 3、4", "休息：5"]);

		// 每張表的每一輪都與資料一致
		const rendered = Array.from(container.querySelectorAll('[data-print="rotation-rounds"]'), (list) =>
			Array.from(list.children, (round) => lines(round).slice(1).join()),
		);
		const expected = ROTATION_TABLES.map(({ players, rounds }) =>
			rounds.map((round) => {
				const matches = round.map(([a1, a2, b1, b2], court) => `場地 ${court + 1}：${a1}、${a2} 對 ${b1}、${b2}`);
				const playing = round.flat();
				const resting = Array.from({ length: players }, (_, index) => index + 1).filter((player) => !playing.includes(player));
				return [...matches, ...(resting.length > 0 ? [`休息：${resting.join("、")}`] : [])].join();
			}),
		);
		expect(rendered).toEqual(expected);
		expect(table(container, 16, 1).textContent).not.toContain("休息");

		// 每張表的說明寫死比對：對手次數、沒同場的組數、連續休息
		expect(Array.from(container.querySelectorAll('[data-print="rotation-note"]'), (note) => note.textContent)).toEqual([
			"同一位對手最多遇到 2 次。",
			"同一位對手最多遇到 2 次。",
			"同一位對手最多遇到 2 次。",
			"同一位對手最多遇到 2 次。人多場地少，最多會連續休息 2 輪。",
			"同一位對手最多遇到 2 次。",
			"同一位對手最多遇到 3 次。",
			"同一位對手最多遇到 3 次。",
			"同一位對手最多遇到 2 次。有 1 對球友整張表都不會同場。",
			"同一位對手最多遇到 2 次。",
			"同一位對手最多遇到 2 次。",
			"同一位對手最多遇到 2 次。",
			"同一位對手最多遇到 2 次。有 3 對球友整張表都不會同場。",
			"同一位對手最多遇到 2 次。有 1 對球友整張表都不會同場。",
			"同一位對手最多遇到 1 次。有 7 對球友整張表都不會同場。",
			"同一位對手最多遇到 2 次。",
		]);
		// 手寫格線每人一格
		expect(table(container, 13, 0).querySelectorAll('[data-print="rotation-names"] > li')).toHaveLength(13);
	});

	it("英文輪轉表不含中日韓字元", async () => {
		const { container } = await renderPage("en");

		const labels = Array.from(container.querySelectorAll("[aria-label]"), (element) => element.getAttribute("aria-label"));
		expect(labels.length).toBeGreaterThan(0);
		expect([container.textContent, ...labels].join(" ")).not.toMatch(CJK_PATTERN);
		expect(table(container, 5, 0).textContent).toContain("Court 1: 1 & 2 vs. 3 & 4");
		expect(table(container, 16, 0).textContent).toContain("You face the same opponent at most once.");
	});

	it("輪轉表的標題、描述與主要網址依語系產生且開放索引", async () => {
		for (const { locale, text, title, url } of LOCALES) {
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title, locale).toBe(title);
			expect(metadata.description, locale).toBe(text.metaDescription);
			expect(metadata.alternates, locale).toEqual({ canonical: url });
			expect("robots" in metadata, locale).toBe(false);
			expect("openGraph" in metadata, locale).toBe(false);
		}
	});
});
