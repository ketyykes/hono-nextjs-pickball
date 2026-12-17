import type { ScoreboardState } from "@pickball/core/scoreboard/types";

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

export function buildScoreOverlayContent(
	state: ScoreboardState,
	texts: OverlayTexts,
): ScoreOverlayContent {
	void state;
	void texts;
	const empty: OverlaySideContent = { label: "", score: 0, marker: "none", highlighted: false };
	return { us: { ...empty }, them: { ...empty }, winnerText: "" };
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
