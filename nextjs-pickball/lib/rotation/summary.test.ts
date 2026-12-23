import { describe, expect, it } from "vitest";
import { restingPlayers, summarizeRotation } from "./summary";

describe("輪轉表的統計", () => {
	it("由對戰資料算出上場數、對手次數、連續休息與休息者", () => {
		// 1 與 3、1 與 4 各當三次對手；5 前兩輪休息、2 最後一輪休息，所以 2 與 5 從未同場
		const rounds = [[[1, 2, 3, 4]], [[1, 2, 3, 4]], [[1, 5, 3, 4]]];

		expect(summarizeRotation({ players: 5, courts: 1, rounds })).toEqual({
			gamesPerPlayer: 3,
			maxOpponentMeetings: 3,
			maxConsecutiveRests: 2,
			pairsNeverTogether: 1,
		});
		expect(rounds.map((round) => restingPlayers(5, round))).toEqual([[5], [5], [2]]);
		expect(restingPlayers(4, [[1, 2, 3, 4]])).toEqual([]);
	});
});
