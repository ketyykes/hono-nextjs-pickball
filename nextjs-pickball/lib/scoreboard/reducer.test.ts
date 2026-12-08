import { describe, it, expect } from "vitest";
import { scoreboardReducer, createInitialState } from "@pickball/core/scoreboard/reducer";
import type { ScoreboardState, TeamPlayers } from "@pickball/core/scoreboard/types";

describe("createInitialState", () => {
	it("預設為雙打、我方先發、0-0-2 起手", () => {
		const state = createInitialState();
		expect(state.mode).toBe("doubles");
		expect(state.servingTeam).toBe("us");
		expect(state.serverNumber).toBe(2);
		expect(state.isFirstServiceOfGame).toBe(true);
		expect(state.status).toBe("setup");
		expect(state.scores).toEqual({ us: 0, them: 0 });
		expect(state.history).toEqual([]);
		expect(state.winner).toBeNull();
	});

	it("可傳入 mode 與 firstServer 客製", () => {
		const state = createInitialState({ mode: "singles", firstServer: "them" });
		expect(state.mode).toBe("singles");
		expect(state.servingTeam).toBe("them");
		expect(state.serverNumber).toBe(1);
		expect(state.isFirstServiceOfGame).toBe(false);
		expect(state.firstServer).toBe("them");
	});
});

describe("scoreboardReducer — 賽前設定", () => {
	it("setup 階段可切換 mode；切換到 singles 時 serverNumber=1、isFirstService=false", () => {
		const state = createInitialState({ targetScore: 15 });
		const next = scoreboardReducer(state, { type: "SET_MODE", mode: "singles" });
		expect(next.mode).toBe("singles");
		expect(next.serverNumber).toBe(1);
		expect(next.isFirstServiceOfGame).toBe(false);
		// 切換比賽形式不應連帶重設目標分數
		expect(next.targetScore).toBe(15);
		// 切換比賽形式不應連帶脫離對戰場次綁定
		expect(next.matchId).toBeNull();
	});

	it("setup 階段可切換 firstServer", () => {
		const state = createInitialState({ targetScore: 21 });
		const next = scoreboardReducer(state, {
			type: "SET_FIRST_SERVER",
			team: "them",
		});
		expect(next.servingTeam).toBe("them");
		// 切換先發球方不應連帶重設目標分數
		expect(next.targetScore).toBe(21);
		// 切換先發球方不應連帶脫離對戰場次綁定
		expect(next.matchId).toBeNull();
	});

	it("setup 階段可切換 targetScore 且保留 mode 與 firstServer", () => {
		const state = createInitialState({ mode: "singles", firstServer: "them" });
		const next = scoreboardReducer(state, { type: "SET_TARGET_SCORE", targetScore: 15 });
		expect(next.targetScore).toBe(15);
		expect(next.mode).toBe("singles");
		expect(next.firstServer).toBe("them");
		expect(next.scores).toEqual({ us: 0, them: 0 });
		// 切換目標分數（獨立計分板）不應連帶產生對戰場次綁定
		expect(next.matchId).toBeNull();
	});

	it("playing 階段 ignore SET_MODE", () => {
		const state: ScoreboardState = { ...createInitialState(), status: "playing" };
		const next = scoreboardReducer(state, { type: "SET_MODE", mode: "singles" });
		expect(next).toBe(state);
	});

	it("playing 階段 ignore SET_FIRST_SERVER", () => {
		const state: ScoreboardState = { ...createInitialState(), status: "playing" };
		const next = scoreboardReducer(state, {
			type: "SET_FIRST_SERVER",
			team: "them",
		});
		expect(next).toBe(state);
	});

	it("finished 階段 ignore SET_MODE", () => {
		const state: ScoreboardState = { ...createInitialState(), status: "finished" };
		const next = scoreboardReducer(state, { type: "SET_MODE", mode: "singles" });
		expect(next).toBe(state);
	});

	it("finished 階段 ignore SET_FIRST_SERVER", () => {
		const state: ScoreboardState = { ...createInitialState(), status: "finished" };
		const next = scoreboardReducer(state, {
			type: "SET_FIRST_SERVER",
			team: "them",
		});
		expect(next).toBe(state);
	});

	it("playing 階段 ignore SET_TARGET_SCORE", () => {
		const state: ScoreboardState = { ...createInitialState(), status: "playing" };
		const next = scoreboardReducer(state, { type: "SET_TARGET_SCORE", targetScore: 15 });
		expect(next).toBe(state);
	});

	it("finished 階段 ignore SET_TARGET_SCORE", () => {
		const state: ScoreboardState = { ...createInitialState(), status: "finished" };
		const next = scoreboardReducer(state, { type: "SET_TARGET_SCORE", targetScore: 15 });
		expect(next).toBe(state);
	});

	it("綁定場次時 setup 階段 ignore SET_TARGET_SCORE", () => {
		const state: ScoreboardState = {
			...createInitialState({ matchId: "m1", targetScore: 15 }),
			status: "setup",
		};
		const next = scoreboardReducer(state, { type: "SET_TARGET_SCORE", targetScore: 11 });
		expect(next).toBe(state);
	});

	it("綁定場次時 setup 階段仍可切換 firstServer", () => {
		const state = createInitialState({ matchId: "m1", targetScore: 15 });
		const next = scoreboardReducer(state, { type: "SET_FIRST_SERVER", team: "them" });
		// 先發球方是每場現場決定的事，綁定不得連帶鎖住它
		expect(next.firstServer).toBe("them");
		expect(next.servingTeam).toBe("them");
		// 切換後仍留在原場次，且該輪分制不變
		expect(next.matchId).toBe("m1");
		expect(next.targetScore).toBe(15);
	});
});

describe("scoreboardReducer — RALLY_WON", () => {
	it("首次 RALLY_WON 從 setup → playing 並記錄 history", () => {
		const state = createInitialState();
		const next = scoreboardReducer(state, { type: "RALLY_WON", winner: "us" });
		expect(next.status).toBe("playing");
		expect(next.scores).toEqual({ us: 1, them: 0 });
		expect(next.history).toEqual([{ type: "RALLY_WON", winner: "us" }]);
	});

	it("達到勝利條件時 → status=finished, winner 設定", () => {
		const state: ScoreboardState = {
			...createInitialState({ mode: "singles" }),
			scores: { us: 10, them: 5 },
			status: "playing",
		};
		const next = scoreboardReducer(state, { type: "RALLY_WON", winner: "us" });
		expect(next.status).toBe("finished");
		expect(next.winner).toBe("us");
		expect(next.scores).toEqual({ us: 11, them: 5 });
	});

	it("finished 後 RALLY_WON 被 ignore", () => {
		const state: ScoreboardState = {
			...createInitialState(),
			status: "finished",
			winner: "us",
			scores: { us: 11, them: 7 },
		};
		const next = scoreboardReducer(state, { type: "RALLY_WON", winner: "them" });
		expect(next).toBe(state);
	});
});

describe("scoreboardReducer — UNDO", () => {
	it("空 history 時 UNDO 不變 state", () => {
		const state = createInitialState();
		const next = scoreboardReducer(state, { type: "UNDO" });
		expect(next).toBe(state);
	});

	it("UNDO 後 state 等於少做一次 RALLY_WON 的結果", () => {
		const start = createInitialState();
		const afterOne = scoreboardReducer(start, { type: "RALLY_WON", winner: "us" });
		const afterTwo = scoreboardReducer(afterOne, { type: "RALLY_WON", winner: "us" });
		const undone = scoreboardReducer(afterTwo, { type: "UNDO" });
		expect(undone.scores).toEqual(afterOne.scores);
		expect(undone.servingTeam).toBe(afterOne.servingTeam);
		expect(undone.serverNumber).toBe(afterOne.serverNumber);
		expect(undone.history).toEqual(afterOne.history);
	});

	it("UNDO 退到開賽時 status 回到 setup", () => {
		const start = createInitialState();
		const afterOne = scoreboardReducer(start, { type: "RALLY_WON", winner: "us" });
		const undone = scoreboardReducer(afterOne, { type: "UNDO" });
		expect(undone.status).toBe("setup");
		expect(undone.history).toEqual([]);
	});

	it("UNDO 後保留 targetScore，不退回預設 11", () => {
		// 21 分制打到 12-0：這個比分在 11 分制下早已結束，21 分制下仍在進行
		let state = createInitialState({ targetScore: 21 });
		for (let i = 0; i < 12; i++) {
			state = scoreboardReducer(state, { type: "RALLY_WON", winner: "us" });
		}
		expect(state.scores).toEqual({ us: 12, them: 0 });
		expect(state.status).toBe("playing");

		const undone = scoreboardReducer(state, { type: "UNDO" });

		expect(undone.targetScore).toBe(21);
		expect(undone.scores).toEqual({ us: 11, them: 0 });
		// targetScore 若在 replay 時被重設為 11，11-0 會被誤判為比賽結束
		expect(undone.status).toBe("playing");
	});

	it("UNDO 與 RESET 後保留 matchId，不退回 null", () => {
		let state = createInitialState({ matchId: "m1" });
		state = scoreboardReducer(state, { type: "RALLY_WON", winner: "us" });

		const undone = scoreboardReducer(state, { type: "UNDO" });
		// UNDO 以「重建初始 state 後 replay」實作，若未帶入 matchId 會靜默脫離綁定
		expect(undone.matchId).toBe("m1");

		const resetState = scoreboardReducer(undone, { type: "RESET" });
		expect(resetState.matchId).toBe("m1");
	});

	it("UNDO 與 RESET 後保留 courtNumber，不退回 null", () => {
		let state = createInitialState({ courtNumber: 3 });
		state = scoreboardReducer(state, { type: "RALLY_WON", winner: "us" });

		const undone = scoreboardReducer(state, { type: "UNDO" });
		// courtNumber 與 matchId 的失效路徑同構：UNDO 以「重建初始 state 後 replay」實作，
		// 若未帶入 courtNumber 會在使用者按下 Undo 的瞬間靜默清掉場地標示
		expect(undone.courtNumber).toBe(3);

		const resetState = scoreboardReducer(undone, { type: "RESET" });
		expect(resetState.courtNumber).toBe(3);
	});

	it("UNDO 與 RESET 後保留 teamPlayers，不退回 null", () => {
		const teamPlayers: TeamPlayers = {
			us: [{ name: "小明", colorFrom: "#000000", colorTo: "#111111", foreground: "#ffffff" }],
			them: [{ name: "小華", colorFrom: "#222222", colorTo: "#333333", foreground: "#ffffff" }],
		};
		let state = createInitialState({ teamPlayers });
		state = scoreboardReducer(state, { type: "RALLY_WON", winner: "us" });

		const undone = scoreboardReducer(state, { type: "UNDO" });
		// teamPlayers 與 matchId／courtNumber 的失效路徑同構：UNDO 以「重建初始 state 後
		// replay」實作，若未帶入 teamPlayers 會在使用者按下 Undo 的瞬間靜默清掉球員姓名色塊
		expect(undone.teamPlayers).toEqual(teamPlayers);

		const resetState = scoreboardReducer(undone, { type: "RESET" });
		expect(resetState.teamPlayers).toEqual(teamPlayers);
	});
});

describe("scoreboardReducer — RESET", () => {
	it("RESET 保留 mode、firstServer 與 targetScore，清空分數與 history、status 回 setup", () => {
		const state: ScoreboardState = {
			...createInitialState({ mode: "singles", firstServer: "them", targetScore: 15 }),
			scores: { us: 11, them: 7 },
			status: "finished",
			winner: "us",
			history: [
				{ type: "RALLY_WON", winner: "us" },
				{ type: "RALLY_WON", winner: "us" },
			],
		};
		const next = scoreboardReducer(state, { type: "RESET" });
		expect(next.mode).toBe("singles");
		expect(next.firstServer).toBe("them");
		expect(next.servingTeam).toBe("them");
		expect(next.targetScore).toBe(15);
		expect(next.scores).toEqual({ us: 0, them: 0 });
		expect(next.status).toBe("setup");
		expect(next.winner).toBeNull();
		expect(next.history).toEqual([]);
	});
});

describe("scoreboardReducer — HYDRATE", () => {
	it("HYDRATE 原樣保留帶入的 matchId", () => {
		const persisted: ScoreboardState = {
			...createInitialState({ matchId: "m1", targetScore: 15 }),
			scores: { us: 3, them: 2 },
			status: "playing",
		};
		const next = scoreboardReducer(createInitialState(), { type: "HYDRATE", state: persisted });
		// hydrate 是重整後唯一的還原路徑，此處掉了 matchId 等同每次重整都靜默脫離綁定
		expect(next.matchId).toBe("m1");
		expect(next.scores).toEqual({ us: 3, them: 2 });
	});

	it("HYDRATE 原樣保留帶入的 teamPlayers", () => {
		const teamPlayers: TeamPlayers = {
			us: [{ name: "小明", colorFrom: "#000000", colorTo: "#111111", foreground: "#ffffff" }],
			them: [{ name: "小華", colorFrom: "#222222", colorTo: "#333333", foreground: "#ffffff" }],
		};
		const persisted: ScoreboardState = {
			...createInitialState({ teamPlayers }),
			scores: { us: 3, them: 2 },
			status: "playing",
		};
		const next = scoreboardReducer(createInitialState(), { type: "HYDRATE", state: persisted });
		// hydrate 是重整後唯一的還原路徑，此處掉了 teamPlayers 等同每次重整都靜默清空球員顯示
		expect(next.teamPlayers).toEqual(teamPlayers);
		expect(next.scores).toEqual({ us: 3, them: 2 });
	});
});

describe("scoreboardReducer — 落地得分制", () => {
	it("落地得分制雙打起手為發球員 1 且沒有 0-0-2", () => {
		const state = createInitialState({ mode: "doubles", scoringMode: "rally" });
		expect(state.serverNumber).toBe(1);
		expect(state.isFirstServiceOfGame).toBe(false);
	});

	it("落地得分制：接發方取得致勝分時比賽結束", () => {
		const state: ScoreboardState = {
			...createInitialState({ mode: "singles", firstServer: "them", scoringMode: "rally" }),
			scores: { us: 10, them: 9 },
			status: "playing",
		};
		const next = scoreboardReducer(state, { type: "RALLY_WON", winner: "us" });
		expect(next.scores).toEqual({ us: 11, them: 9 });
		expect(next.status).toBe("finished");
		expect(next.winner).toBe("us");
		expect(next.servingTeam).toBe("us");
	});
});

describe("scoreboardReducer — SET_SCORING_MODE", () => {
	it("setup 階段可切換計分方式並重建起手狀態", () => {
		const state = createInitialState({ mode: "doubles", firstServer: "them", targetScore: 15 });
		const rally = scoreboardReducer(state, { type: "SET_SCORING_MODE", scoringMode: "rally" });
		expect(rally.scoringMode).toBe("rally");
		expect(rally.serverNumber).toBe(1);
		expect(rally.isFirstServiceOfGame).toBe(false);

		const back = scoreboardReducer(rally, { type: "SET_SCORING_MODE", scoringMode: "sideOut" });
		expect(back.scoringMode).toBe("sideOut");
		expect(back.serverNumber).toBe(2);
		expect(back.isFirstServiceOfGame).toBe(true);
		expect(back.mode).toBe("doubles");
		expect(back.firstServer).toBe("them");
		expect(back.targetScore).toBe(15);
	});

	it("playing 與 finished 階段忽略 SET_SCORING_MODE", () => {
		const base = createInitialState();
		const playing: ScoreboardState = { ...base, status: "playing", scores: { us: 3, them: 2 } };
		const finished: ScoreboardState = {
			...base,
			status: "finished",
			scores: { us: 11, them: 5 },
			winner: "us",
		};
		const action = { type: "SET_SCORING_MODE", scoringMode: "rally" } as const;
		expect(scoreboardReducer(playing, action)).toBe(playing);
		expect(scoreboardReducer(finished, action)).toBe(finished);
	});

	it("綁定對戰場次時任何階段都忽略 SET_SCORING_MODE", () => {
		const bound = createInitialState({ matchId: "m1" });
		const next = scoreboardReducer(bound, { type: "SET_SCORING_MODE", scoringMode: "rally" });
		expect(next).toBe(bound);
	});

	it("落地得分制下 Undo 與重置後仍為落地得分制", () => {
		let state = createInitialState({ mode: "singles", scoringMode: "rally" });
		state = scoreboardReducer(state, { type: "RALLY_WON", winner: "us" });
		state = scoreboardReducer(state, { type: "RALLY_WON", winner: "them" });
		const afterTwo = state;
		state = scoreboardReducer(state, { type: "RALLY_WON", winner: "them" });

		const undone = scoreboardReducer(state, { type: "UNDO" });
		expect(undone.scoringMode).toBe("rally");
		expect(undone.scores).toEqual(afterTwo.scores);
		expect(undone.servingTeam).toBe(afterTwo.servingTeam);
		expect(undone).toEqual(afterTwo);

		const reset = scoreboardReducer(state, { type: "RESET" });
		expect(reset.scoringMode).toBe("rally");
		expect(reset.scores).toEqual({ us: 0, them: 0 });
		expect(reset.status).toBe("setup");
	});

	it("變更比賽形式、先發球方或目標分數時保留計分方式", () => {
		let state = createInitialState({ scoringMode: "rally" });
		state = scoreboardReducer(state, { type: "SET_MODE", mode: "singles" });
		expect(state.scoringMode).toBe("rally");
		state = scoreboardReducer(state, { type: "SET_FIRST_SERVER", team: "them" });
		expect(state.scoringMode).toBe("rally");
		state = scoreboardReducer(state, { type: "SET_TARGET_SCORE", targetScore: 21 });
		expect(state.scoringMode).toBe("rally");
	});
});
