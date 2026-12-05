import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import enMessages from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { HistoryRecordCard } from "./HistoryRecordCard";

const labels = enMessages.matchmakerLabels;
const history = enMessages.matchmakerHistory;

// 以裝置時區的本地時間建立，才能和元件（裝置時區格式化）對得上
function localIso(hour: number, minute: number): string {
	return new Date(2026, 2, 4, hour, minute).toISOString();
}

function buildDoublesEntry(overrides: Partial<MatchHistoryEntry> = {}): MatchHistoryEntry {
	return {
		format: "doubles",
		doublesComposition: "mixed",
		matchId: "m-doubles",
		courtNumber: 2,
		playedAt: localIso(5, 6),
		teamA: {
			rating: 3,
			players: [
				{ id: "a1", name: "Amy", ratingBefore: 3, ratingAfter: 3.2 },
				{ id: "a2", name: "Ben", ratingBefore: 3, ratingAfter: 3.2 },
			],
		},
		teamB: {
			rating: 3,
			players: [
				{ id: "b1", name: "Cara", ratingBefore: 3, ratingAfter: 2.8 },
				{ id: "b2", name: "Dan", ratingBefore: 3, ratingAfter: 2.8 },
			],
		},
		scoreA: 11,
		scoreB: 7,
		winner: "teamA",
		...overrides,
	} as MatchHistoryEntry;
}

function buildSinglesDrawEntry(): MatchHistoryEntry {
	return {
		format: "singles",
		matchId: "m-draw",
		courtNumber: 1,
		playedAt: localIso(5, 6),
		teamA: { rating: 3, players: [{ id: "a1", name: "Amy", ratingBefore: 3, ratingAfter: 3 }] },
		teamB: { rating: 3, players: [{ id: "b1", name: "Cara", ratingBefore: 3, ratingAfter: 3 }] },
		scoreA: 9,
		scoreB: 9,
		winner: "draw",
	};
}

afterEach(() => {
	cleanup();
});

describe("HistoryRecordCard 英文語系", () => {
	it("英文語系的歷史紀錄卡顯示英文場地、對戰方式、隊名、勝方與日期", () => {
		setTestLocale("en");
		const entry = buildDoublesEntry();
		const { container, unmount } = render(<HistoryRecordCard entry={entry} />);

		expect(screen.getByText("Court 2")).not.toBeNull();
		expect(screen.getByText("Doubles")).not.toBeNull();
		expect(screen.getByText("Mixed doubles")).not.toBeNull();
		expect(screen.getByText(`Match ID: ${entry.matchId}`)).not.toBeNull();

		// 兩隊標籤與勝方標示的位置：第一隊（teamA）是勝方，第二隊不得有「Win」
		const teamA = screen.getByTestId("history-record-m-doubles-team-a");
		const teamB = screen.getByTestId("history-record-m-doubles-team-b");
		expect(within(teamA).getByText(labels.team.teamA)).not.toBeNull();
		expect(within(teamA).getByText("Amy")).not.toBeNull();
		expect(within(teamA).getByText("Ben")).not.toBeNull();
		expect(within(teamA).getByText(history.card.win)).not.toBeNull();
		expect(within(teamB).getByText(labels.team.teamB)).not.toBeNull();
		expect(within(teamB).getByText("Cara")).not.toBeNull();
		expect(within(teamB).getByText("Dan")).not.toBeNull();
		expect(within(teamB).queryByText(history.card.win)).toBeNull();
		expect(labels.team.teamA).toBe("Team 1");
		expect(labels.team.teamB).toBe("Team 2");
		expect(history.card.win).toBe("Win");

		const expectedTime = new Intl.DateTimeFormat("en", {
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
			hour: "2-digit",
			minute: "2-digit",
			hourCycle: "h23",
		}).format(new Date(entry.playedAt));
		const time = container.querySelector("time");
		expect(time?.textContent).toBe(expectedTime);
		// 另以字面量鎖住英文格式，避免期望值與元件同步寫錯選項
		expect(time?.textContent).toBe("03/04/2026, 05:06");
		expect(time?.getAttribute("dateTime")).toBe(entry.playedAt);
		expect(container.textContent?.replace(/Amy|Ben|Cara|Dan/g, "")).not.toMatch(CJK_PATTERN);

		unmount();
		// 平局：兩隊各有「Draw」，且不得出現「Win」
		const { container: drawContainer } = render(<HistoryRecordCard entry={buildSinglesDrawEntry()} />);
		const drawA = screen.getByTestId("history-record-m-draw-team-a");
		const drawB = screen.getByTestId("history-record-m-draw-team-b");
		expect(within(drawA).getByText(labels.draw)).not.toBeNull();
		expect(within(drawB).getByText(labels.draw)).not.toBeNull();
		expect(labels.draw).toBe("Draw");
		expect(within(drawA).getByText(labels.team.teamA)).not.toBeNull();
		expect(within(drawB).getByText(labels.team.teamB)).not.toBeNull();
		expect(screen.queryByText(history.card.win)).toBeNull();
		expect(screen.getByText("Singles")).not.toBeNull();
		expect(drawContainer.textContent?.replace(/Amy|Cara/g, "")).not.toMatch(CJK_PATTERN);
	});

	// regression guard：加入即綠。E2E 以 <time> 文字比對 CSV 日期欄，依賴此格式
	it("中文語系的對戰時間仍為 YYYY/MM/DD HH:mm", () => {
		setTestLocale("zh-TW");
		const { container, rerender } = render(<HistoryRecordCard entry={buildDoublesEntry({ courtNumber: 1 })} />);

		expect(container.querySelector("time")?.textContent).toBe("2026/03/04 05:06");
		expect(screen.getByText("第 1 場地")).not.toBeNull();

		// 午夜時段：未指定 h23 時 zh-TW 會輸出「上午12:06」
		rerender(<HistoryRecordCard entry={buildDoublesEntry({ playedAt: localIso(0, 6) })} />);
		expect(container.querySelector("time")?.textContent).toBe("2026/03/04 00:06");
	});

	// 格式器依語系快取，站內切換語系時不得沿用另一語系的格式器；行為已實作，屬 regression guard
	it("切換語系後對戰時間依各自語系格式化", () => {
		const entry = buildDoublesEntry();
		const expectations = [
			["en", "03/04/2026, 05:06"],
			["zh-TW", "2026/03/04 05:06"],
			["en", "03/04/2026, 05:06"],
		] as const;
		for (const [locale, expected] of expectations) {
			setTestLocale(locale);
			const { container } = render(<HistoryRecordCard entry={entry} />);
			expect(container.querySelector("time")?.textContent).toBe(expected);
			cleanup();
		}
	});

	// regression guard：加入即綠。中文各分支（單打平局、雙打各組成、勝方、對戰 ID）逐字不變
	it("中文語系的對戰方式、組成、隊名、勝方、平手與對戰 ID 逐字不變", () => {
		setTestLocale("zh-TW");
		const compositions = [
			["mixed", "混雙"],
			["mens", "男雙"],
			["womens", "女雙"],
			["general", "一般雙打"],
		] as const;
		for (const [composition, text] of compositions) {
			const { unmount } = render(
				<HistoryRecordCard entry={buildDoublesEntry({ doublesComposition: composition })} />,
			);
			expect(screen.getByText("雙打")).not.toBeNull();
			expect(screen.getByText(text)).not.toBeNull();
			expect(screen.getByText("對戰 ID：m-doubles")).not.toBeNull();
			const teamA = screen.getByTestId("history-record-m-doubles-team-a");
			const teamB = screen.getByTestId("history-record-m-doubles-team-b");
			expect(within(teamA).getByText("第一隊")).not.toBeNull();
			expect(within(teamA).getByText("勝")).not.toBeNull();
			expect(within(teamB).getByText("第二隊")).not.toBeNull();
			expect(within(teamB).queryByText("勝")).toBeNull();
			unmount();
		}

		render(<HistoryRecordCard entry={buildSinglesDrawEntry()} />);
		expect(screen.getByText("單打")).not.toBeNull();
		expect(within(screen.getByTestId("history-record-m-draw-team-a")).getByText("平手")).not.toBeNull();
		expect(within(screen.getByTestId("history-record-m-draw-team-b")).getByText("平手")).not.toBeNull();
		expect(screen.queryByText("勝")).toBeNull();
	});
});
