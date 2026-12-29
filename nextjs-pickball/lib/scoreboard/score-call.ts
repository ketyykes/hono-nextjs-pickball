import type { ScoreboardState } from "@pickball/core/scoreboard/types";

/** 下一球開打前要報的數字：發球方、接球方，發球得分制雙打再加第幾位發球員。 */
export function scoreCallNumbers(state: ScoreboardState): number[] {
	const receivingTeam = state.servingTeam === "us" ? "them" : "us";
	const numbers = [state.scores[state.servingTeam], state.scores[receivingTeam]];
	if (state.mode === "doubles" && state.scoringMode === "sideOut") numbers.push(state.serverNumber);
	return numbers;
}
