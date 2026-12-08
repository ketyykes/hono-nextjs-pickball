import { describe, expect, it } from "vitest";
import type { Round, RoundMatch } from "@pickball/core/matchmaker/round-types";
import type { Player } from "@pickball/core/matchmaker/types";
import { buildMatchSlotSeed } from "@/lib/matchmaker/scoreboard-binding";
import { isMissingPlayerName } from "./missing-player";

// 只在測試檔跨目錄匯入 lib/matchmaker：產品碼的 lib/scoreboard 不得相依對戰分配，
// 這裡用真實 seed 才鎖得住「寫入端」與「辨識端」的佔位字面量一致。
function makePlayer(id: string, name: string): Player {
	return {
		id,
		name,
		gender: "other",
		colorFrom: "#000000",
		colorTo: "#ffffff",
		rating: 4,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-08-27T00:00:00.000Z",
	};
}

const round: Round = {
	roundNumber: 1,
	createdAt: "2026-08-27T00:00:00.000Z",
	format: "doubles",
	courtCount: 2,
	targetScore: 11,
	scoringMode: "sideOut",
	matches: [],
	restingPlayerIds: [],
	seenSignatures: { teammateKeys: [], opponentKeys: [], fullMatchKeys: [] },
	timer: null,
};

const match: RoundMatch = {
	id: "match-1",
	courtNumber: 1,
	format: "doubles",
	doublesComposition: "general",
	teams: [
		{ playerIds: ["p1", "p2"], rating: 1000 },
		{ playerIds: ["p3", "p4"], rating: 1000 },
	],
	status: "pending",
	scores: null,
	winner: null,
	completedAt: null,
	playerRatings: [],
};

describe("missing-player", () => {
	it("綁定 seed 中查無此人的球員名稱會被辨識為已離開名單的佔位值", () => {
		// p2 不在名單，但仍出現在 match.teams 的 playerIds 中
		const players = [
			makePlayer("p1", "陳小美"),
			makePlayer("p3", "王小明"),
			makePlayer("p4", "張小強"),
		];

		const seed = buildMatchSlotSeed(round, match, players);

		expect(isMissingPlayerName(seed.teamPlayers?.us[1].name ?? "")).toBe(true);
		expect(isMissingPlayerName("陳小美")).toBe(false);
		expect(isMissingPlayerName(seed.teamPlayers?.us[0].name ?? "")).toBe(false);
	});
});
