import { describe, expect, it } from "vitest";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import { computePlayerRecap } from "./player-recap";

/** 強度一律填這個值，方便檢查結果沒有外洩 */
const RATING = 3.14;

type Match = readonly [teamA: readonly string[], teamB: readonly string[], scoreA: number, scoreB: number];

function playedAtOf(order: number): string {
	return new Date(Date.UTC(2026, 11, 23, 2, order)).toISOString();
}

function buildEntries(matches: readonly Match[]): MatchHistoryEntry[] {
	const toTeam = (ids: readonly string[]) => ({
		rating: RATING,
		players: ids.map((id) => ({ id, name: `球員-${id}`, ratingBefore: RATING, ratingAfter: RATING })),
	});
	return matches.map(([teamA, teamB, scoreA, scoreB], index) => {
		let winner: MatchHistoryEntry["winner"] = "draw";
		if (scoreA > scoreB) winner = "teamA";
		if (scoreB > scoreA) winner = "teamB";
		const base = {
			matchId: `m${index + 1}`,
			courtNumber: 1,
			playedAt: playedAtOf(index + 1),
			teamA: toTeam(teamA),
			teamB: toTeam(teamB),
			scoreA,
			scoreB,
			winner,
		};
		return teamA.length === 2
			? { ...base, format: "doubles", doublesComposition: "general" }
			: { ...base, format: "singles" };
	});
}

function player(id: string) {
	return { id, name: `球員-${id}` };
}

const PLAYER_A = { id: "a", name: "目前的名字" };

describe("computePlayerRecap", () => {
	it("只統計該球員上場的紀錄，結果與傳入順序無關", () => {
		const entries = buildEntries([
			[["b", "c"], ["d", "e"], 11, 0],
			[["a", "b"], ["c", "d"], 11, 4],
			[["a", "b"], ["c", "d"], 11, 7],
			[["a", "c"], ["b", "d"], 6, 11],
			[["a", "b"], ["c", "e"], 11, 5],
			[["d", "e"], ["c", "a"], 9, 11],
		]);

		const recap = computePlayerRecap(entries, PLAYER_A);

		expect(recap).toEqual({
			player: PLAYER_A,
			firstPlayedAt: playedAtOf(2),
			latestPlayedAt: playedAtOf(6),
			matchCount: 5,
			winCount: 4,
			pointCount: 50,
			longestWinStreak: 2,
			topPartners: { count: 3, holders: [[player("b")]] },
			closestWin: {
				teamA: [player("c"), PLAYER_A],
				teamB: [player("d"), player("e")],
				scoreA: 11,
				scoreB: 9,
			},
		});
		expect(computePlayerRecap([...entries].reverse(), PLAYER_A)).toEqual(recap);
	});

	it("沒有獲勝、只有一場或連勝中斷時，對應的項目為空", () => {
		const lost = computePlayerRecap(buildEntries([[["a", "b"], ["c", "d"], 3, 11]]), PLAYER_A);
		expect(lost).toMatchObject({ winCount: 0, longestWinStreak: null, topPartners: null, closestWin: null });

		const wonSingles = computePlayerRecap(buildEntries([[["b"], ["a"], 8, 11]]), PLAYER_A);
		expect(wonSingles).toMatchObject({ winCount: 1, longestWinStreak: null, topPartners: null });
		expect(wonSingles.closestWin).toEqual({ teamA: [PLAYER_A], teamB: [player("b")], scoreA: 11, scoreB: 8 });

		const interrupted = computePlayerRecap(
			buildEntries([
				[["a"], ["b"], 11, 8],
				[["a"], ["b"], 9, 9],
				[["a"], ["b"], 11, 6],
			]),
			PLAYER_A,
		);
		expect(interrupted).toMatchObject({ matchCount: 3, winCount: 2, longestWinStreak: null });
	});

	it("最常搭檔並列時全部列出，結果不含強度分數", () => {
		const recap = computePlayerRecap(
			buildEntries([
				[["a", "b"], ["c", "d"], 11, 4],
				[["a", "c"], ["b", "d"], 11, 7],
				[["b", "a"], ["c", "d"], 11, 4],
				[["c", "a"], ["b", "d"], 11, 7],
			]),
			PLAYER_A,
		);

		expect(recap.topPartners).toEqual({ count: 2, holders: [[player("b")], [player("c")]] });
		expect(JSON.stringify(recap)).not.toContain(String(RATING));
	});

	it("其他人採區間內最後一場的姓名，即使那一場所選球員沒有上場", () => {
		const entries = buildEntries([
			[["a", "b"], ["c", "d"], 11, 4],
			[["a", "b"], ["c", "d"], 11, 7],
			[["b", "c"], ["d", "e"], 11, 7],
		]);
		entries[2].teamA.players[0].name = "新名字";

		const recap = computePlayerRecap(entries, PLAYER_A);

		const renamed = { id: "b", name: "新名字" };
		expect(recap.topPartners?.holders).toEqual([[renamed]]);
		expect(recap.closestWin?.teamA).toEqual([PLAYER_A, renamed]);
	});
});
