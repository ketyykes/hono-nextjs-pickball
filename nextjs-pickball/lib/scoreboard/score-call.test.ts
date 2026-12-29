import { createInitialState, scoreboardReducer } from "@pickball/core/scoreboard/reducer";
import type { ScoreboardState, Team } from "@pickball/core/scoreboard/types";
import { describe, expect, it } from "vitest";
import { scoreCallNumbers } from "./score-call";

function play(state: ScoreboardState, winners: readonly Team[]): ScoreboardState {
	return winners.reduce((current, winner) => scoreboardReducer(current, { type: "RALLY_WON", winner }), state);
}

describe("報分的數字", () => {
	it("發球得分制雙打依序為發球方、接球方與第幾位發球員", () => {
		const start = createInitialState();
		expect(scoreCallNumbers(start)).toEqual([0, 0, 2]);
		// 我方得 2 分後失去發球權，對方得 1 分：發球方的分數在前
		expect(scoreCallNumbers(play(start, ["us", "us"]))).toEqual([2, 0, 2]);
		expect(scoreCallNumbers(play(start, ["us", "us", "them"]))).toEqual([0, 2, 1]);
		expect(scoreCallNumbers(play(start, ["us", "us", "them", "them"]))).toEqual([1, 2, 1]);
		expect(scoreCallNumbers(play(start, ["us", "us", "them", "them", "us"]))).toEqual([1, 2, 2]);
	});

	it("單打與落地得分制只有兩個數字", () => {
		expect(scoreCallNumbers(play(createInitialState({ mode: "singles" }), ["us", "them"]))).toEqual([0, 1]);
		const rally = { ...createInitialState(), scoringMode: "rally" as const };
		expect(scoreCallNumbers(play(rally, ["us", "them"]))).toEqual([1, 1]);
	});
});
