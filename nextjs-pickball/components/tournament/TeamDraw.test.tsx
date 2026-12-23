import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { TeamDraw } from "./TeamDraw";

const SITE_URL = "https://nextjs-pickball.wedsatcoming.workers.dev";
const text = zh.tournamentDraw;

function stubClipboard(writeText?: (value: string) => Promise<void>) {
	Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
	Object.defineProperty(navigator, "clipboard", { configurable: true, value: writeText ? { writeText } : undefined });
}

function fillTeams(names: readonly string[], label: string = text.teams) {
	fireEvent.change(screen.getByLabelText(label), { target: { value: names.join("\n") } });
}

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const resultHeading = () => screen.queryByRole("heading", { level: 2 })?.textContent;
const headingFor = (count: number, teams: number) =>
	text.resultTitle.replace("{count}", String(count)).replace("{teams}", String(teams));

describe("TeamDraw", () => {
	beforeEach(() => {
		// 亂數固定為 0：A、B、C、D 抽成 B、C、D、A
		vi.spyOn(crypto, "getRandomValues").mockImplementation((array) => array);
	});
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
		Reflect.deleteProperty(navigator, "share");
		Reflect.deleteProperty(navigator, "clipboard");
		localStorage.clear();
		resetTestLocale();
	});

	it("抽籤後列出號碼與對戰，分享同樣的內容", async () => {
		for (const { locale, messages, format, expected, url } of [
			{
				locale: "zh-TW",
				messages: zh,
				format: "roundRobin",
				expected: [
					"匹克球抽籤：循環賽（第 1 次，共 4 隊）",
					"1 號：B",
					"2 號：C",
					"3 號：D",
					"4 號：A",
					"",
					"第 1 輪",
					"B 對 A",
					"C 對 D",
					"",
					"第 2 輪",
					"B 對 D",
					"C 對 A",
					"",
					"第 3 輪",
					"B 對 C",
					"D 對 A",
				],
				url: `${SITE_URL}/tournament#round-robin`,
			},
			{
				locale: "en",
				messages: en,
				format: "knockout",
				expected: [
					"Pickleball draw: Single Elimination (draw 1, 4 teams)",
					"1. B",
					"2. C",
					"3. D",
					"4. A",
					"",
					"Semifinals",
					"Match 1: B vs. A",
					"Match 2: C vs. D",
					"",
					"Final",
					"Match 3: Winner of match 1 vs. Winner of match 2",
				],
				url: `${SITE_URL}/en/tournament#knockout`,
			},
		] as const) {
			setTestLocale(locale);
			const writeText = vi.fn(async () => {});
			stubClipboard(writeText);
			const draw = messages.tournamentDraw;
			const { container } = render(<TeamDraw />);
			fillTeams(["A", "B", "C", "D"], draw.teams);
			fireEvent.click(screen.getByRole("radio", { name: messages.tournament[format] }));
			press(draw.draw);

			expect(document.activeElement).toBe(screen.getByRole("heading", { level: 2 }));
			const shown = Array.from(container.querySelectorAll("[data-draw-line]"), (line) => line.textContent);
			expect(shown).toEqual(expected.slice(1).filter((line) => line !== ""));

			await act(async () => press(draw.share));
			expect(writeText.mock.calls).toEqual([[[...expected, url].join("\n")]]);
			expect(screen.getByRole("status").textContent).toBe(draw.copied);
			cleanup();
			localStorage.clear();
		}
	});

	it("隊數不符或隊名重複時說明原因，不抽籤", () => {
		const names = (count: number) => Array.from({ length: count }, (_, index) => `T${index}`);
		render(<TeamDraw />);
		for (const [format, teams, message] of [
			["roundRobin", names(2), "循環賽可以排 3 到 8 隊，現在有 2 隊。"],
			["roundRobin", names(9), "循環賽可以排 3 到 8 隊，現在有 9 隊。"],
			["knockout", names(3), "單淘汰可以排 4 到 16 隊，現在有 3 隊。"],
			["knockout", names(17), "單淘汰可以排 4 到 16 隊，現在有 17 隊。"],
			["knockout", ["A", "B", "C", "B"], "有兩隊都叫「B」，請改成不同的名字。"],
		] as const) {
			fireEvent.click(screen.getByRole("radio", { name: zh.tournament[format] }));
			fillTeams(teams);
			press(text.draw);
			expect(screen.getByRole("alert").textContent).toBe(message);
			expect(resultHeading()).toBeUndefined();
			fillTeams([...teams, "Z"]);
			expect(screen.getByRole("alert").textContent).toBe("");
		}
	});

	it("同樣的隊伍重抽會累加次數，換隊伍或賽制重新計算", () => {
		const { unmount } = render(<TeamDraw />);
		fillTeams(["A", "B", "C", "D"]);
		press(text.draw);
		expect(resultHeading()).toBe(headingFor(1, 4));
		press(text.redraw);
		expect(resultHeading()).toBe(headingFor(2, 4));

		const button = screen.getByRole("button", { name: text.redraw });
		fireEvent.click(button, { detail: 1 });
		fireEvent.click(button, { detail: 2 });
		expect(resultHeading()).toBe(headingFor(3, 4));

		// 重新整理後接著算
		unmount();
		render(<TeamDraw />);
		expect(resultHeading()).toBe(headingFor(3, 4));
		fillTeams(["D", "C", "B", "A"]);
		press(text.redraw);
		expect(resultHeading()).toBe(headingFor(4, 4));

		fireEvent.click(screen.getByRole("radio", { name: zh.tournament.knockout }));
		press(text.redraw);
		expect(resultHeading()).toBe(headingFor(1, 4));

		fillTeams(["D", "C", "B", "A", "E"]);
		expect(resultHeading()).toBe(headingFor(1, 4));
		press(text.redraw);
		expect(resultHeading()).toBe(headingFor(1, 5));
	});
});
