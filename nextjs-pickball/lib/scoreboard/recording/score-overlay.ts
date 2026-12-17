import type { ScoreboardState, Team } from "@pickball/core/scoreboard/types";
import { isMissingPlayerName } from "../missing-player";

export type OverlayMarker = "none" | "serve1" | "serve2" | "winner";

export interface OverlaySideContent {
	label: string;
	score: number;
	marker: OverlayMarker;
	highlighted: boolean;
}

export interface ScoreOverlayContent {
	us: OverlaySideContent;
	them: OverlaySideContent;
	winnerText: string;
}

/** 呼叫端（hook）以當下語系組好的文字；本模組不碰 next-intl */
export interface OverlayTexts {
	teamUs: string;
	teamThem: string;
	missingPlayer: string;
	winner: string;
	pair(first: string, second: string): string;
}

export type MeasureText = (text: string, sizePx: number, weight: number) => number;

export interface OverlayScene {
	rects: Array<{ x: number; y: number; width: number; height: number; color: string }>;
	circles: Array<{ cx: number; cy: number; radius: number; color: string }>;
	texts: Array<{
		text: string;
		x: number;
		y: number;
		align: "left" | "right" | "center";
		sizePx: number;
		weight: number;
		color: string;
	}>;
}

function buildTeamLabel(
	state: ScoreboardState,
	team: Team,
	texts: OverlayTexts,
): string {
	if (state.teamPlayers === null) {
		return team === "us" ? texts.teamUs : texts.teamThem;
	}
	const names = state.teamPlayers[team].map((player) =>
		isMissingPlayerName(player.name) ? texts.missingPlayer : player.name,
	);
	if (names.length >= 2) return texts.pair(names[0], names[1]);
	return names[0];
}

function resolveMarker(state: ScoreboardState, team: Team): OverlayMarker {
	if (state.status === "finished") {
		// 與 captions.ts 同一規則：winner 為 null 時以比分判定
		const winner: Team = state.winner ?? (state.scores.us > state.scores.them ? "us" : "them");
		return team === winner ? "winner" : "none";
	}
	if (team !== state.servingTeam) return "none";
	// 只有雙打發球得分制有第二發球員，其餘一律一顆點
	const isSecondServer =
		state.mode === "doubles" && state.scoringMode === "sideOut" && state.serverNumber === 2;
	return isSecondServer ? "serve2" : "serve1";
}

function buildSide(state: ScoreboardState, team: Team, texts: OverlayTexts): OverlaySideContent {
	const marker = resolveMarker(state, team);
	return {
		label: buildTeamLabel(state, team, texts),
		score: state.scores[team],
		marker,
		highlighted: marker !== "none",
	};
}

export function buildScoreOverlayContent(
	state: ScoreboardState,
	texts: OverlayTexts,
): ScoreOverlayContent {
	return {
		us: buildSide(state, "us", texts),
		them: buildSide(state, "them", texts),
		winnerText: texts.winner,
	};
}

export function overlayBarBox(size: { width: number; height: number }): {
	top: number;
	height: number;
	centerX: number;
} {
	void size;
	return { top: 0, height: 0, centerX: 0 };
}

export function buildOverlayScene(
	content: ScoreOverlayContent,
	size: { width: number; height: number },
	measure: MeasureText,
): OverlayScene {
	void content;
	void size;
	void measure;
	return { rects: [], circles: [], texts: [] };
}
