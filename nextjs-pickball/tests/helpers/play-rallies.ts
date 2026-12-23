import { createInitialState, scoreboardReducer } from "@pickball/core/scoreboard/reducer";
import type { MatchSettings, ScoreboardState, Team } from "@pickball/core/scoreboard/types";

/** 由贏球順序產生真實的對戰狀態（含得分歷史）；預設雙打、發球得分制、我方先發。 */
export function playRallies(
	winners: readonly Team[],
	settings: Partial<MatchSettings> = {},
): ScoreboardState {
	return winners.reduce<ScoreboardState>(
		(state, winner) => scoreboardReducer(state, { type: "RALLY_WON", winner }),
		createInitialState(settings),
	);
}
