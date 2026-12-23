// 首頁「雙打發球輪轉」互動用的純函式：比分、發球權與發球側都由核心套件決定，這裡只換算四個人的站位與說明。
import { scoreboardReducer } from "@pickball/core/scoreboard/reducer";
import { resolveServeSide } from "@pickball/core/scoreboard/rules";
import type { ScoreboardState, ServeSide, Team } from "@pickball/core/scoreboard/types";

export type TeamLabel = "A" | "B";
export type PlayerLabel = `${TeamLabel}${1 | 2}`;

export const TEAM_LABELS = { us: "A", them: "B" } as const satisfies Record<Team, TeamLabel>;

export interface RotationView {
	/** 每隊站在右側與左側的球員，左右以面向球網為準。 */
	positions: Record<Team, Record<ServeSide, PlayerLabel>>;
	/** 下一球的發球員與接發球員；這局已結束時為 `null`。 */
	serve: { team: Team; side: ServeSide; server: PlayerLabel; receiver: PlayerLabel } | null;
	/** 下一球的報分；這局已結束時只有兩隊分數。 */
	scoreCall: string;
}

export type RotationNote =
	| { kind: "start" }
	| { kind: "point"; team: TeamLabel; server: PlayerLabel }
	| { kind: "secondServer"; team: TeamLabel; server: PlayerLabel; side: ServeSide }
	| { kind: "sideOut"; from: TeamLabel; to: TeamLabel; server: PlayerLabel }
	| { kind: "finished"; team: TeamLabel };

// 規則書 5.B.3：開局站右側的人，在該隊分數為偶數時站右側、奇數時站左側
function positionsOf(team: Team, score: number): Record<ServeSide, PlayerLabel> {
	const label = TEAM_LABELS[team];
	if (score % 2 === 0) return { right: `${label}1`, left: `${label}2` };
	return { right: `${label}2`, left: `${label}1` };
}

export function getRotationView(state: ScoreboardState): RotationView {
	const { scores, servingTeam, serverNumber } = state;
	const receivingTeam: Team = servingTeam === "us" ? "them" : "us";
	const positions = { us: positionsOf("us", scores.us), them: positionsOf("them", scores.them) };
	const scoreText = `${scores[servingTeam]}-${scores[receivingTeam]}`;
	if (state.status === "finished") return { positions, serve: null, scoreCall: scoreText };

	const side = resolveServeSide(state);
	return {
		positions,
		serve: {
			team: servingTeam,
			side,
			server: positions[servingTeam][side],
			// 兩隊面對面，斜對角的人站在自己的同一側
			receiver: positions[receivingTeam][side],
		},
		scoreCall: `${scoreText}-${serverNumber}`,
	};
}

/** 說明最後一球為什麼造成目前的站位；還沒打任何一球時說明開局。 */
export function describeLastRally(state: ScoreboardState): RotationNote {
	if (state.winner !== null) return { kind: "finished", team: TEAM_LABELS[state.winner] };
	const { serve } = getRotationView(state);
	if (serve === null || state.history.length === 0) return { kind: "start" };

	const before = scoreboardReducer(state, { type: "UNDO" });
	const team = TEAM_LABELS[state.servingTeam];
	if (before.servingTeam !== state.servingTeam) {
		return { kind: "sideOut", from: TEAM_LABELS[before.servingTeam], to: team, server: serve.server };
	}
	if (before.serverNumber !== state.serverNumber) {
		return { kind: "secondServer", team, server: serve.server, side: serve.side };
	}
	return { kind: "point", team, server: serve.server };
}
