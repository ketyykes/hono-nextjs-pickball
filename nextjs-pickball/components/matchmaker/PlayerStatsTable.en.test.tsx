import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import type { PlayerStat } from "@/lib/matchmaker/player-stats";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { PlayerStatsTable } from "./PlayerStatsTable";

function buildStat(overrides: Partial<PlayerStat> = {}): PlayerStat {
	return {
		id: "p1",
		name: "Amy",
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		onRoster: true,
		currentRating: 3.5,
		gamesPlayed: 10,
		wins: 6,
		losses: 4,
		draws: 0,
		winRate: 0.6,
		ratingDelta: 0.42,
		mostFrequentPartner: "Cara",
		mostFrequentOpponent: "Dan",
		...overrides,
	};
}

function rowCellTexts(id: string): (string | null)[] {
	return within(screen.getByTestId(`player-stat-row-${id}`))
		.getAllByRole("cell")
		.map((cell) => cell.textContent);
}

afterEach(() => {
	cleanup();
});

describe("PlayerStatsTable 英文語系", () => {
	it("英文語系的排行榜欄位、可存取名稱與標示為英文", () => {
		setTestLocale("en");
		const onRoster = buildStat();
		const offRoster = buildStat({
			id: "p2",
			name: "Eve",
			onRoster: false,
			currentRating: 2.25,
			gamesPlayed: 3,
			wins: 1,
			losses: 1,
			draws: 1,
			winRate: 1 / 3,
			ratingDelta: -0.1,
			mostFrequentPartner: null,
			mostFrequentOpponent: "Zed",
		});
		const { container } = render(<PlayerStatsTable stats={[onRoster, offRoster]} />);

		expect(screen.getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual([
			"Rank",
			"Player",
			"Current rating",
			"Played",
			"W-L-D",
			"Win rate",
			"Rating change",
			"Top partner",
			"Top opponent",
		]);
		expect(screen.getByRole("table", { name: "Player leaderboard" })).not.toBeNull();

		// 欄位內容與表頭逐欄對齊：搭檔與對手兩欄不得對調，勝率與強度格式不變
		expect(rowCellTexts("p1")).toEqual(["1", "Amy", "3.50", "10", "6 - 4 - 0", "60%", "+0.42", "Cara", "Dan"]);
		expect(rowCellTexts("p2")).toEqual([
			"2",
			"EveNo longer on roster",
			"2.25",
			"3",
			"1 - 1 - 1",
			"33%",
			"-0.10",
			"No record",
			"Zed",
		]);
		expect(within(screen.getByTestId("player-stat-row-p1")).queryByText("No longer on roster")).toBeNull();
		expect(container.textContent?.replace(/Amy|Cara|Dan|Eve|Zed/g, "")).not.toMatch(CJK_PATTERN);
	});
});
