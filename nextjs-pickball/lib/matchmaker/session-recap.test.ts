// lib/matchmaker/session-recap.test.ts
import { describe, expect, it } from "vitest";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import { computeSessionRecap, recapFileName } from "./session-recap";

/** 強度一律填這個值，方便檢查結果沒有外洩 */
const RATING = 3.14;

interface MatchInput {
	/** 第幾場；決定對戰時間（每場晚一分鐘）與 matchId */
	order: number;
	teamA: readonly string[];
	teamB: readonly string[];
	score: readonly [number, number];
	/** 覆寫姓名；未列出的球員以「球員-id」為名 */
	names?: Readonly<Record<string, string>>;
}

function makeEntry({ order, teamA, teamB, score, names = {} }: MatchInput): MatchHistoryEntry {
	const [scoreA, scoreB] = score;
	const toTeam = (ids: readonly string[]) => ({
		rating: RATING,
		players: ids.map((id) => ({
			id,
			name: names[id] ?? `球員-${id}`,
			ratingBefore: RATING,
			ratingAfter: RATING,
		})),
	});
	let winner: MatchHistoryEntry["winner"] = "draw";
	if (scoreA > scoreB) winner = "teamA";
	if (scoreB > scoreA) winner = "teamB";
	const base = {
		matchId: `m${order}`,
		courtNumber: 1,
		playedAt: new Date(Date.UTC(2026, 11, 23, 2, order)).toISOString(),
		teamA: toTeam(teamA),
		teamB: toTeam(teamB),
		scoreA,
		scoreB,
		winner,
	};
	return teamA.length === 2
		? { ...base, format: "doubles", doublesComposition: "general" }
		: { ...base, format: "singles" };
}

function fiveMatches(): MatchHistoryEntry[] {
	return [
		makeEntry({ order: 1, teamA: ["a", "b"], teamB: ["c", "d"], score: [11, 9] }),
		makeEntry({ order: 2, teamA: ["a", "b"], teamB: ["c", "d"], score: [11, 4] }),
		makeEntry({ order: 3, teamA: ["a", "c"], teamB: ["b", "d"], score: [11, 7] }),
		makeEntry({ order: 4, teamA: ["a", "b"], teamB: ["c", "e"], score: [13, 11] }),
		makeEntry({ order: 5, teamA: ["a", "d"], teamB: ["b", "c"], score: [6, 11] }),
	];
}

function player(id: string) {
	return { id, name: `球員-${id}` };
}

/** 兩場單打的最接近的一場，只留比分與球員 id 供比對 */
function closestOf(...matches: MatchInput[]) {
	const { closestMatch } = computeSessionRecap(matches.map(makeEntry));
	if (closestMatch === null) return null;
	return {
		score: [closestMatch.scoreA, closestMatch.scoreB],
		players: [...closestMatch.teamA, ...closestMatch.teamB].map(({ id }) => id),
	};
}

describe("computeSessionRecap", () => {
	it("統計總場次、上場人數與總得分，且結果與傳入順序無關", () => {
		const entries = fiveMatches();

		const recap = computeSessionRecap(entries);

		expect(recap.matchCount).toBe(5);
		expect(recap.playerCount).toBe(5);
		expect(recap.pointCount).toBe(94);
		expect(recap.latestPlayedAt).toBe(entries[4].playedAt);
		expect(computeSessionRecap([...entries].reverse())).toEqual(recap);
	});

	it("最接近的一場取分差最小者，同分差取總分較高者，再相同取較晚者", () => {
		const singles = (order: number, ids: readonly [string, string], score: readonly [number, number]): MatchInput => ({
			order,
			teamA: [ids[0]],
			teamB: [ids[1]],
			score,
		});

		// 分差較小者
		expect(closestOf(singles(1, ["a", "b"], [11, 9]), singles(2, ["a", "b"], [11, 3]))?.score).toEqual([11, 9]);
		// 平手視為分差 0
		expect(closestOf(singles(1, ["a", "b"], [10, 10]), singles(2, ["a", "b"], [11, 10]))?.score).toEqual([10, 10]);
		// 同分差取總分較高者，即使它比較早
		expect(closestOf(singles(1, ["a", "b"], [13, 11]), singles(2, ["a", "b"], [11, 9]))?.score).toEqual([13, 11]);
		// 分差與總分都相同取較晚者
		expect(closestOf(singles(1, ["a", "b"], [11, 9]), singles(2, ["c", "d"], [11, 9]))?.players).toEqual(["c", "d"]);
		// 0 比 0 不列入
		expect(closestOf(singles(1, ["a", "b"], [0, 0]), singles(2, ["a", "b"], [11, 3]))?.score).toEqual([11, 3]);
		expect(closestOf(singles(1, ["a", "b"], [0, 0]))).toBeNull();
		// 五場範例為第 4 場，兩隊球員與比分都照原紀錄
		expect(computeSessionRecap(fiveMatches()).closestMatch).toEqual({
			teamA: [player("a"), player("b")],
			teamB: [player("c"), player("e")],
			scoreA: 13,
			scoreB: 11,
		});
	});

	it("最長連勝以平手與落敗中斷，未滿 5 場的球員不列入", () => {
		// 甲：勝、勝、平、勝、敗；乙另有 4 場且全勝
		const matches = [
			makeEntry({ order: 1, teamA: ["甲"], teamB: ["x1"], score: [11, 5] }),
			makeEntry({ order: 2, teamA: ["甲"], teamB: ["x2"], score: [11, 5] }),
			makeEntry({ order: 3, teamA: ["甲"], teamB: ["x3"], score: [9, 9] }),
			makeEntry({ order: 4, teamA: ["x4"], teamB: ["甲"], score: [5, 11] }),
			makeEntry({ order: 5, teamA: ["甲"], teamB: ["x5"], score: [5, 11] }),
			makeEntry({ order: 6, teamA: ["乙"], teamB: ["y1"], score: [11, 5] }),
			makeEntry({ order: 7, teamA: ["乙"], teamB: ["y2"], score: [11, 5] }),
			makeEntry({ order: 8, teamA: ["乙"], teamB: ["y3"], score: [11, 5] }),
			makeEntry({ order: 9, teamA: ["乙"], teamB: ["y4"], score: [11, 5] }),
		];

		expect(computeSessionRecap(matches).longestWinStreak).toEqual({ count: 2, holders: [[player("甲")]] });
		// 少了第一場，甲也只剩 4 場
		expect(computeSessionRecap(matches.slice(1)).longestWinStreak).toBeNull();
		// 五場範例：a 前四場全勝
		expect(computeSessionRecap(fiveMatches()).longestWinStreak).toEqual({ count: 4, holders: [[player("a")]] });
	});

	it("出場最多與最常搭檔列出所有並列者，最高只有 1 次時不列", () => {
		const five = computeSessionRecap(fiveMatches());
		expect(five.mostPlayed).toEqual({ count: 5, holders: [[player("a")], [player("b")], [player("c")]] });
		expect(five.topPartners).toEqual({ count: 3, holders: [[player("a"), player("b")]] });

		const oneDoubles = computeSessionRecap(fiveMatches().slice(0, 1));
		expect(oneDoubles.mostPlayed).toBeNull();
		expect(oneDoubles.topPartners).toBeNull();

		// 相同兩人的兩場單打，第二場左右對調
		const twoSingles = computeSessionRecap([
			makeEntry({ order: 1, teamA: ["a"], teamB: ["b"], score: [11, 5] }),
			makeEntry({ order: 2, teamA: ["b"], teamB: ["a"], score: [11, 5] }),
		]);
		expect(twoSingles.mostPlayed).toEqual({ count: 2, holders: [[player("a")], [player("b")]] });
		expect(twoSingles.topPartners).toBeNull();
	});

	it("同一人當天改名時採最後一場的姓名，結果不含強度分數", () => {
		const entries = fiveMatches();
		entries[4] = makeEntry({
			order: 5,
			teamA: ["a", "d"],
			teamB: ["b", "c"],
			score: [6, 11],
			names: { a: "新姓名" },
		});

		const recap = computeSessionRecap(entries);

		const renamed = { id: "a", name: "新姓名" };
		expect(recap.playerCount).toBe(5);
		expect(recap.closestMatch?.teamA).toEqual([renamed, player("b")]);
		expect(recap.longestWinStreak?.holders).toEqual([[renamed]]);
		expect(recap.mostPlayed?.holders[0]).toEqual([renamed]);
		expect(recap.topPartners?.holders).toEqual([[renamed, player("b")]]);
		const serialized = JSON.stringify(recap);
		expect(serialized).not.toMatch(/rating/i);
		expect(serialized).not.toContain(String(RATING));
	});
});

describe("recapFileName", () => {
	it("檔名日期採裝置時區", () => {
		expect(recapFileName(new Date(2026, 11, 3, 7).toISOString())).toBe("pickleball-recap-20261203.png");
	});
});
