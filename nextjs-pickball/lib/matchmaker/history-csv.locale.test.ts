import { describe, it, expect } from "vitest";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import { CJK_PATTERN } from "@/tests/cjk";
import { parseCsv } from "./csv";
import { historyToCsv } from "./history-csv";

const TAIPEI_TIME_ZONE = "Asia/Taipei";

const EN_HEADERS = [
	"Date",
	"Time",
	"Format",
	"Doubles type",
	"Court",
	"Team 1 players",
	"Team 2 players",
	"Score",
	"Winner",
	"Rating before",
	"Rating after",
];

/** 混雙、第一隊獲勝；各員分數互不相同，才能抓到球員欄對調。 */
const MIXED_TEAM_A_WIN: MatchHistoryEntry = {
	matchId: "match-en-1",
	courtNumber: 3,
	playedAt: "2026-08-23T16:30:00.000Z",
	format: "doubles",
	doublesComposition: "mixed",
	teamA: {
		rating: 4.0,
		players: [
			{ id: "a1", name: "A", ratingBefore: 3.1, ratingAfter: 4.1 },
			{ id: "a2", name: "B", ratingBefore: 3.2, ratingAfter: 4.2 },
		],
	},
	teamB: {
		rating: 4.0,
		players: [
			{ id: "b1", name: "C", ratingBefore: 3.3, ratingAfter: 4.3 },
			{ id: "b2", name: "D", ratingBefore: 3.4, ratingAfter: 4.4 },
		],
	},
	scoreA: 11,
	scoreB: 7,
	winner: "teamA",
};

/** 單打、平局。 */
const SINGLES_DRAW: MatchHistoryEntry = {
	matchId: "match-en-2",
	courtNumber: 1,
	playedAt: "2026-08-23T01:02:03.000Z",
	format: "singles",
	teamA: { rating: 4.0, players: [{ id: "p1", name: "E", ratingBefore: 3.9, ratingAfter: 4.0 }] },
	teamB: { rating: 4.0, players: [{ id: "p2", name: "F", ratingBefore: 4.1, ratingAfter: 4.0 }] },
	scoreA: 9,
	scoreB: 9,
	winner: "draw",
};

/** 雙打、第二隊獲勝：Winner 欄要是 Team 2，才抓得到隊名對調。 */
const GENERAL_TEAM_B_WIN: MatchHistoryEntry = {
	...MIXED_TEAM_A_WIN,
	matchId: "match-en-3",
	doublesComposition: "general",
	scoreA: 5,
	scoreB: 11,
	winner: "teamB",
};

function stripBom(text: string): string {
	return text.replace(/^﻿/, "");
}

describe("historyToCsv 的語系", () => {
	it("英文語系匯出的標題列與對戰方式、雙打組成、勝方欄為英文", () => {
		const options = { locale: "en", timeZone: TAIPEI_TIME_ZONE } as const;
		const csv = historyToCsv([MIXED_TEAM_A_WIN, SINGLES_DRAW, GENERAL_TEAM_B_WIN], options);
		const rows = parseCsv(csv);

		expect(stripBom(csv).split("\r\n")[0]).toBe(
			"Date,Time,Format,Doubles type,Court,Team 1 players,Team 2 players,Score,Winner,Rating before,Rating after",
		);
		expect(rows[0]).toEqual(EN_HEADERS);

		// 第一隊獲勝的混雙：UTC 16:30 對台北是隔天 00:30，日期時間與語系無關
		expect(rows[1]).toEqual([
			"2026-08-24",
			"00:30:00",
			"Doubles",
			"Mixed doubles",
			"3",
			"A; B",
			"C; D",
			"11–7",
			"Team 1",
			"3.10; 3.20; 3.30; 3.40",
			"4.10; 4.20; 4.30; 4.40",
		]);

		// 平局：單打的雙打組成留空，勝方為 Draw
		expect(rows[2][2]).toBe("Singles");
		expect(rows[2][3]).toBe("");
		expect(rows[2][7]).toBe("9–9");
		expect(rows[2][8]).toBe("Draw");

		// 第二隊獲勝：勝方為 Team 2，一般雙打為 Open doubles
		expect(rows[3][3]).toBe("Open doubles");
		expect(rows[3][7]).toBe("5–11");
		expect(rows[3][8]).toBe("Team 2");

		// 整份輸出除球員姓名外不含中日韓字元（本測試的姓名都是英文字母，整份檢查即可）
		expect(CJK_PATTERN.test(csv)).toBe(false);

		// 日期、時間欄與 zh-TW 輸出相同
		const zhRows = parseCsv(historyToCsv([MIXED_TEAM_A_WIN, SINGLES_DRAW, GENERAL_TEAM_B_WIN], {
			locale: "zh-TW",
			timeZone: TAIPEI_TIME_ZONE,
		}));
		for (let index = 1; index < rows.length; index += 1) {
			expect(rows[index].slice(0, 2)).toEqual(zhRows[index].slice(0, 2));
		}
		expect(zhRows[1][8]).toBe("第一隊");
	});
});
