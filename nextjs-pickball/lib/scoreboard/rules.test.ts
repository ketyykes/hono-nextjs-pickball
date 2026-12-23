import { describe, it, expect } from "vitest";
import {
	applyRallyResult,
	getServeSide,
	isGameWon,
	resolveServeSide,
} from "@pickball/core/scoreboard/rules";
import type { ScoreboardState, Team } from "@pickball/core/scoreboard/types";
import { playRallies } from "@/tests/helpers/play-rallies";

function singlesInitial(overrides: Partial<ScoreboardState> = {}): ScoreboardState {
	return {
		mode: "singles",
		scores: { us: 0, them: 0 },
		servingTeam: "us",
		serverNumber: 1,
		isFirstServiceOfGame: false,
		history: [],
		status: "setup",
		winner: null,
		firstServer: "us",
		targetScore: 11,
		matchId: null,
		courtNumber: null,
		teamPlayers: null,
		scoringMode: "sideOut",
		...overrides,
	};
}

describe("getServeSide", () => {
	it("發球方分數偶數時從右場發", () => {
		expect(getServeSide(0)).toBe("right");
		expect(getServeSide(2)).toBe("right");
		expect(getServeSide(10)).toBe("right");
	});

	it("發球方分數奇數時從左場發", () => {
		expect(getServeSide(1)).toBe("left");
		expect(getServeSide(3)).toBe("left");
		expect(getServeSide(9)).toBe("left");
	});
});

describe("isGameWon", () => {
	it("任一方未達 11 → 未贏", () => {
		expect(isGameWon({ us: 10, them: 9 }, 11)).toEqual({ won: false, winner: null });
		expect(isGameWon({ us: 0, them: 0 }, 11)).toEqual({ won: false, winner: null });
	});

	it("達 11 但差距未滿 2 → 未贏（延長賽，雙方領先皆然）", () => {
		expect(isGameWon({ us: 11, them: 10 }, 11)).toEqual({ won: false, winner: null });
		expect(isGameWon({ us: 12, them: 11 }, 11)).toEqual({ won: false, winner: null });
		expect(isGameWon({ us: 10, them: 11 }, 11)).toEqual({ won: false, winner: null });
		expect(isGameWon({ us: 11, them: 12 }, 11)).toEqual({ won: false, winner: null });
	});

	it("達 11 且差距 ≥ 2 → 我方贏", () => {
		expect(isGameWon({ us: 11, them: 9 }, 11)).toEqual({ won: true, winner: "us" });
		expect(isGameWon({ us: 13, them: 11 }, 11)).toEqual({ won: true, winner: "us" });
	});

	it("對方達 11 且差距 ≥ 2 → 對方贏", () => {
		expect(isGameWon({ us: 7, them: 11 }, 11)).toEqual({ won: true, winner: "them" });
		expect(isGameWon({ us: 11, them: 13 }, 11)).toEqual({ won: true, winner: "them" });
	});

	it("雙方平局 → 未贏", () => {
		expect(isGameWon({ us: 11, them: 11 }, 11)).toEqual({ won: false, winner: null });
		expect(isGameWon({ us: 12, them: 12 }, 11)).toEqual({ won: false, winner: null });
	});

	it("15 分制：11-0 尚未達標 → 未贏", () => {
		expect(isGameWon({ us: 11, them: 0 }, 15)).toEqual({ won: false, winner: null });
	});

	it("15 分制：達 15 且差距 ≥ 2 → 勝，差距 1 → 延長", () => {
		expect(isGameWon({ us: 15, them: 13 }, 15)).toEqual({ won: true, winner: "us" });
		expect(isGameWon({ us: 15, them: 14 }, 15)).toEqual({ won: false, winner: null });
		expect(isGameWon({ us: 16, them: 14 }, 15)).toEqual({ won: true, winner: "us" });
		expect(isGameWon({ us: 13, them: 15 }, 15)).toEqual({ won: true, winner: "them" });
	});

	it("21 分制：達 21 且差距 ≥ 2 → 勝，差距 1 → 延長", () => {
		expect(isGameWon({ us: 21, them: 19 }, 21)).toEqual({ won: true, winner: "us" });
		expect(isGameWon({ us: 21, them: 20 }, 21)).toEqual({ won: false, winner: null });
		// 20-18 在 11 分制下會判勝，21 分制下未達門檻——這是本 task 的核心行為差異
		expect(isGameWon({ us: 20, them: 18 }, 21)).toEqual({ won: false, winner: null });
		expect(isGameWon({ us: 19, them: 21 }, 21)).toEqual({ won: true, winner: "them" });
	});
});

function doublesPlaying(overrides: Partial<ScoreboardState> = {}): ScoreboardState {
	return {
		mode: "doubles",
		scores: { us: 3, them: 2 },
		servingTeam: "us",
		serverNumber: 1,
		isFirstServiceOfGame: false,
		history: [],
		status: "playing",
		winner: null,
		firstServer: "us",
		targetScore: 11,
		matchId: null,
		courtNumber: null,
		teamPlayers: null,
		scoringMode: "sideOut",
		...overrides,
	};
}

describe("applyRallyResult — 單打", () => {
	it("發球方贏 → 該方 +1，發球權不變", () => {
		const state = singlesInitial();
		const next = applyRallyResult(state, "us");
		expect(next.scores).toEqual({ us: 1, them: 0 });
		expect(next.servingTeam).toBe("us");
		expect(next.serverNumber).toBe(1);
	});

	it("接發方贏 → side-out，雙方分數不變", () => {
		const state = singlesInitial({ scores: { us: 3, them: 2 } });
		const next = applyRallyResult(state, "them");
		expect(next.scores).toEqual({ us: 3, them: 2 });
		expect(next.servingTeam).toBe("them");
		expect(next.serverNumber).toBe(1);
	});
});

describe("applyRallyResult — 雙打標準輪換", () => {
	it("發球方 #1 輸 → 同隊 #2 接手", () => {
		const state = doublesPlaying({ serverNumber: 1 });
		const next = applyRallyResult(state, "them");
		expect(next.servingTeam).toBe("us");
		expect(next.serverNumber).toBe(2);
		expect(next.scores).toEqual({ us: 3, them: 2 });
	});

	it("發球方 #2 輸 → side-out 給對方，serverNumber 重置為 1", () => {
		const state = doublesPlaying({ serverNumber: 2 });
		const next = applyRallyResult(state, "them");
		expect(next.servingTeam).toBe("them");
		expect(next.serverNumber).toBe(1);
		expect(next.scores).toEqual({ us: 3, them: 2 });
	});

	it("發球方贏 → 該方 +1，serverNumber 不變", () => {
		const state = doublesPlaying({ serverNumber: 2 });
		const next = applyRallyResult(state, "us");
		expect(next.scores).toEqual({ us: 4, them: 2 });
		expect(next.servingTeam).toBe("us");
		expect(next.serverNumber).toBe(2);
	});
});

describe("applyRallyResult — 雙打 0-0-2 起手", () => {
	it("開賽方輸（isFirstServiceOfGame=true, serverNumber=2）→ 直接 side-out", () => {
		const state: ScoreboardState = {
			mode: "doubles",
			scores: { us: 0, them: 0 },
			servingTeam: "us",
			serverNumber: 2,
			isFirstServiceOfGame: true,
			history: [],
			status: "setup",
			winner: null,
			firstServer: "us",
			targetScore: 11,
			matchId: null,
			courtNumber: null,
			teamPlayers: null,
			scoringMode: "sideOut",
		};
		const next = applyRallyResult(state, "them");
		expect(next.servingTeam).toBe("them");
		expect(next.serverNumber).toBe(1);
		expect(next.isFirstServiceOfGame).toBe(false);
	});

	it("開賽方贏 → +1，isFirstServiceOfGame 變 false", () => {
		const state: ScoreboardState = {
			mode: "doubles",
			scores: { us: 0, them: 0 },
			servingTeam: "us",
			serverNumber: 2,
			isFirstServiceOfGame: true,
			history: [],
			status: "setup",
			winner: null,
			firstServer: "us",
			targetScore: 11,
			matchId: null,
			courtNumber: null,
			teamPlayers: null,
			scoringMode: "sideOut",
		};
		const next = applyRallyResult(state, "us");
		expect(next.scores).toEqual({ us: 1, them: 0 });
		expect(next.serverNumber).toBe(2);
		expect(next.isFirstServiceOfGame).toBe(false);
	});
});

describe("applyRallyResult — 落地得分制", () => {
	it("落地得分制：發球方贏球 +1 且續發", () => {
		const state = doublesPlaying({ scoringMode: "rally", serverNumber: 1 });
		const next = applyRallyResult(state, "us");
		expect(next.scores).toEqual({ us: 4, them: 2 });
		expect(next.servingTeam).toBe("us");
	});

	it("落地得分制：接發方贏球 +1 並取得發球權", () => {
		const state = doublesPlaying({ scoringMode: "rally", serverNumber: 1 });
		const next = applyRallyResult(state, "them");
		expect(next.scores).toEqual({ us: 3, them: 3 });
		expect(next.servingTeam).toBe("them");
	});

	it("落地得分制：雙打連續失球都直接換發，發球員編號維持 1", () => {
		const state = doublesPlaying({ scoringMode: "rally", serverNumber: 1 });
		const afterFirst = applyRallyResult(state, "them");
		const afterSecond = applyRallyResult(afterFirst, "us");
		expect(afterFirst.servingTeam).toBe("them");
		expect(afterFirst.serverNumber).toBe(1);
		expect(afterSecond.servingTeam).toBe("us");
		expect(afterSecond.serverNumber).toBe(1);
	});

	it("落地得分制：取得發球權後依該隊分數決定發球位置", () => {
		const state = doublesPlaying({
			scoringMode: "rally",
			serverNumber: 1,
			scores: { us: 2, them: 0 },
		});
		const next = applyRallyResult(state, "them");
		expect(next.servingTeam).toBe("them");
		expect(getServeSide(next.scores.them)).toBe("left");
	});
});

// 只依規則書 5.B 搬動四位球員的站位追蹤器：刻意不看分數，也不使用被測模組的任何函式，
// 才能獨立驗證 resolveServeSide
interface CourtTracker {
	right: Record<Team, string>;
	left: Record<Team, string>;
	servingTeam: Team;
	server: string;
	isSecondServer: boolean;
}

function startTracker(firstServer: Team): CourtTracker {
	const right = { us: "us-A", them: "them-A" };
	return {
		right,
		left: { us: "us-B", them: "them-B" },
		servingTeam: firstServer,
		server: right[firstServer],
		isSecondServer: true, // 開局的先發球員視為第二發球員（5.B.2）
	};
}

function trackRally(court: CourtTracker, winner: Team): CourtTracker {
	const { servingTeam, right, left } = court;
	// 發球方得分：兩位隊友互換左右，同一人續發
	if (winner === servingTeam) {
		return {
			...court,
			right: { ...right, [servingTeam]: left[servingTeam] },
			left: { ...left, [servingTeam]: right[servingTeam] },
		};
	}
	// 第一發球員失球：隊友在原地接著發
	if (!court.isSecondServer) {
		const partner = court.server === right[servingTeam] ? left[servingTeam] : right[servingTeam];
		return { ...court, server: partner, isSecondServer: true };
	}
	// 換發：由對方站在右側的球員先發
	return { ...court, servingTeam: winner, server: right[winner], isSecondServer: false };
}

describe("resolveServeSide", () => {
	it("換發後第一發球員從右場先發，與該隊分數奇偶無關", () => {
		const state = playRallies(["us", "us", "us", "them", "us", "us"]);
		expect(state).toMatchObject({
			scores: { us: 3, them: 0 },
			servingTeam: "us",
			serverNumber: 1,
		});
		expect(resolveServeSide(state)).toBe("right");
	});

	it("同一輪每得一分左右交替", () => {
		const regained: Team[] = ["us", "us", "us", "them", "us", "us"];
		const atFour = playRallies([...regained, "us"]);
		expect(atFour.scores.us).toBe(4);
		expect(resolveServeSide(atFour)).toBe("left");

		const atFive = playRallies([...regained, "us", "us"]);
		expect(atFive.scores.us).toBe(5);
		expect(resolveServeSide(atFive)).toBe("right");
	});

	it("第一發球員失球後，第二發球員從另一側發球", () => {
		const scoreless = playRallies(["us", "them"], { firstServer: "them" });
		expect(scoreless).toMatchObject({
			scores: { us: 0, them: 0 },
			servingTeam: "us",
			serverNumber: 2,
		});
		expect(resolveServeSide(scoreless)).toBe("left");

		const afterOnePoint = playRallies(["us", "us", "them"], { firstServer: "them" });
		expect(afterOnePoint).toMatchObject({
			scores: { us: 1, them: 0 },
			servingTeam: "us",
			serverNumber: 2,
		});
		expect(resolveServeSide(afterOnePoint)).toBe("right");
	});

	it("開局 0-0-2 從右場發，第一輪依分數奇偶交替", () => {
		const states = [playRallies([]), playRallies(["us"]), playRallies(["us", "us"])];
		expect(states.map((state) => state.serverNumber)).toEqual([2, 2, 2]);
		expect(states.map((state) => resolveServeSide(state))).toEqual(["right", "left", "right"]);
	});

	it("單打與落地得分制雙打沿用分數奇偶", () => {
		const singles = playRallies(["us", "us", "us", "them", "us"], { mode: "singles" });
		expect(singles).toMatchObject({ scores: { us: 3, them: 0 }, servingTeam: "us" });
		expect(resolveServeSide(singles)).toBe("left");
		expect(resolveServeSide(singles)).toBe(getServeSide(3));

		const rallyDoubles = playRallies(["them", "us"], { scoringMode: "rally" });
		expect(rallyDoubles).toMatchObject({ scores: { us: 1, them: 1 }, servingTeam: "us" });
		expect(resolveServeSide(rallyDoubles)).toBe("left");
		expect(resolveServeSide(rallyDoubles)).toBe(getServeSide(1));
	});

	it("得分歷史與狀態不符時退回分數奇偶且不拋錯", () => {
		const state = doublesPlaying({
			scores: { us: 7, them: 5 },
			servingTeam: "them",
			serverNumber: 2,
			history: [],
		});
		expect(resolveServeSide(state)).toBe("left");
		expect(resolveServeSide({ ...state, scores: { us: 7, them: 4 } })).toBe("right");
	});

	it("十球以內的所有局面都與四人站位追蹤器一致", () => {
		const teams: Team[] = ["us", "them"];
		const mismatches: string[] = [];
		let visited = 0;

		function visit(firstServer: Team, winners: Team[], court: CourtTracker) {
			visited += 1;
			const state = playRallies(winners, { firstServer });
			const label = `${firstServer} 先發：${winners.join(" ")}`;

			const trackedSide = court.server === court.right[court.servingTeam] ? "right" : "left";
			const resolvedSide = resolveServeSide(state);
			if (state.servingTeam !== court.servingTeam || resolvedSide !== trackedSide) {
				mismatches.push(`${label} → 應為 ${trackedSide}，得到 ${resolvedSide}`);
			}
			// 追蹤器自身的檢查（5.B.3）：開局在右側的球員，於該隊偶數分時都在右側
			for (const team of teams) {
				const isStarterOnRight = court.right[team] === `${team}-A`;
				if (isStarterOnRight !== (state.scores[team] % 2 === 0)) {
					mismatches.push(`${label} → ${team} 的站位不符 5.B.3`);
				}
			}

			if (winners.length === 10) return;
			for (const winner of teams) {
				visit(firstServer, [...winners, winner], trackRally(court, winner));
			}
		}

		for (const firstServer of teams) {
			visit(firstServer, [], startTracker(firstServer));
		}

		expect(visited).toBe(4094);
		expect(mismatches).toEqual([]);
	});
});
