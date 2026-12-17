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

/**
 * 一張畫面的繪製指令，順序固定，測試與繪製端都依賴它：
 * - rects：底色、我方底線、對方底線
 * - texts：我方隊名、我方分數、冒號、對方分數、對方隊名；比賽結束時勝字排最後
 */
export interface OverlayScene {
	rects: Array<{ x: number; y: number; width: number; height: number; color: string }>;
	circles: Array<{ cx: number; cy: number; radius: number; color: string }>;
	texts: Array<{
		text: string;
		x: number;
		/** 垂直中心；繪製端須以 textBaseline = "middle" 繪製 */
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

// 版面常數：除特別註明外都是比分條高度 u 的倍數，使各種解析度下的比例一致
const BAR_HEIGHT_RATIO = 0.07; // u 為畫面短邊的 7%
const BAR_TOP_RATIO = 0.4;
const LABEL_FONT_RATIO = 0.46;
const SCORE_FONT_RATIO = 0.6;
const LABEL_FONT_WEIGHT = 700;
const SCORE_FONT_WEIGHT = 800;
const GAP_RATIO = 0.22;
const PADDING_RATIO = 0.3;
const DOT_RADIUS_RATIO = 0.09;
const DOT_SPACING_IN_RADII = 2.6; // 兩顆點圓心相距為半徑的倍數
const UNDERLINE_RATIO = 0.06;
const UNDERLINE_MIN_PX = 2;
/** 寬度上限為畫面寬的比例：直向畫面窄，給比較多比例 */
const LANDSCAPE_MAX_WIDTH_RATIO = 0.7;
const PORTRAIT_MAX_WIDTH_RATIO = 0.9;
/** 以兩位數量測分數槽寬，個位數與兩位數時比分條才不會跳動 */
const SCORE_SLOT_SAMPLE = "00";
const ELLIPSIS = "…";

const HIGHLIGHT_COLOR = "#facc15";
const PLAIN_COLOR = "#ffffff";
const BAR_BACKGROUND = "rgba(15, 23, 42, 0.82)";
const US_UNDERLINE_COLOR = "#10b981";
const THEM_UNDERLINE_COLOR = "#f43f5e";

interface OverlaySize {
	width: number;
	height: number;
}

function barUnit(size: OverlaySize): number {
	return Math.round(Math.min(size.width, size.height) * BAR_HEIGHT_RATIO);
}

/** 比分條的位置與高度只由畫面尺寸決定，與文字無關；E2E 也用它決定取樣點 */
export function overlayBarBox(size: OverlaySize): {
	top: number;
	height: number;
	centerX: number;
} {
	const unit = barUnit(size);
	return { top: Math.round(unit * BAR_TOP_RATIO), height: unit, centerX: size.width / 2 };
}

/**
 * 自尾端逐字移除並補上「…」，直到寬度不超過可用寬度。
 * 以 Array.from 切字，避免把代理對（如 emoji）從中間切壞。
 * 可用寬度為 0 或負值時迴圈仍會在字元用完時結束，只留下「…」。
 */
function truncateLabel(
	label: string,
	maxWidth: number,
	measureLabel: (text: string) => number,
): string {
	if (measureLabel(label) <= maxWidth) return label;
	const chars = Array.from(label);
	while (chars.length > 0 && measureLabel(chars.join("") + ELLIPSIS) > maxWidth) {
		chars.pop();
	}
	return chars.join("") + ELLIPSIS;
}

export function buildOverlayScene(
	content: ScoreOverlayContent,
	size: OverlaySize,
	measure: MeasureText,
): OverlayScene {
	const { top, height: unit, centerX } = overlayBarBox(size);
	const centerY = top + unit / 2;
	const labelSize = Math.round(unit * LABEL_FONT_RATIO);
	const scoreSize = Math.round(unit * SCORE_FONT_RATIO);
	const gap = Math.round(unit * GAP_RATIO);
	const pad = Math.round(unit * PADDING_RATIO);
	const dotRadius = Math.round(unit * DOT_RADIUS_RATIO);
	const dotSpacing = dotRadius * DOT_SPACING_IN_RADII;
	const maxWidthRatio =
		size.width >= size.height ? LANDSCAPE_MAX_WIDTH_RATIO : PORTRAIT_MAX_WIDTH_RATIO;

	const colonWidth = measure(":", scoreSize, SCORE_FONT_WEIGHT);
	const scoreSlotWidth = measure(SCORE_SLOT_SAMPLE, scoreSize, SCORE_FONT_WEIGHT);
	const dotsWidth = dotSpacing + dotRadius * 2;
	const winnerWidth = measure(content.winnerText, labelSize, LABEL_FONT_WEIGHT);
	// 標記槽固定預留兩顆點與勝字中較寬者，換發球或比賽結束時隊名位置才不會移動
	const markerSlotWidth = Math.max(dotsWidth, winnerWidth);

	// 冒號中心到隊名靠近中央那一側的距離（兩側鏡射，兩邊相同）
	// 由內而外依 分數 → 標記 → 隊名 排列
	const scoreEdgeOffset = colonWidth / 2 + gap;
	const markerEdgeOffset = scoreEdgeOffset + scoreSlotWidth + gap;
	const labelEdgeOffset = markerEdgeOffset + markerSlotWidth + gap;

	const maxBarWidth = size.width * maxWidthRatio;
	const labelMaxWidth = (maxBarWidth - labelEdgeOffset * 2) / 2 - pad;
	const measureLabel = (text: string): number => measure(text, labelSize, LABEL_FONT_WEIGHT);
	const usLabel = truncateLabel(content.us.label, labelMaxWidth, measureLabel);
	const themLabel = truncateLabel(content.them.label, labelMaxWidth, measureLabel);
	// 以較寬的一側隊名對稱計算，另一側雖然較短也留同樣的空間
	const labelWidth = Math.max(measureLabel(usLabel), measureLabel(themLabel));
	const halfBarWidth = labelEdgeOffset + labelWidth + pad;

	const scene: OverlayScene = { rects: [], circles: [], texts: [] };
	scene.rects.push({
		x: centerX - halfBarWidth,
		y: top,
		width: halfBarWidth * 2,
		height: unit,
		color: BAR_BACKGROUND,
	});

	const underlineHeight = Math.max(UNDERLINE_MIN_PX, Math.round(unit * UNDERLINE_RATIO));
	const underlineWidth = halfBarWidth - pad - scoreEdgeOffset;
	const underlineY = top + unit - underlineHeight;
	scene.rects.push(
		{
			x: centerX - scoreEdgeOffset - underlineWidth,
			y: underlineY,
			width: underlineWidth,
			height: underlineHeight,
			color: US_UNDERLINE_COLOR,
		},
		{
			x: centerX + scoreEdgeOffset,
			y: underlineY,
			width: underlineWidth,
			height: underlineHeight,
			color: THEM_UNDERLINE_COLOR,
		},
	);

	const colorOf = (highlighted: boolean): string => (highlighted ? HIGHLIGHT_COLOR : PLAIN_COLOR);

	scene.texts.push(
		{
			text: usLabel,
			x: centerX - labelEdgeOffset,
			y: centerY,
			align: "right",
			sizePx: labelSize,
			weight: LABEL_FONT_WEIGHT,
			color: PLAIN_COLOR,
		},
		{
			text: String(content.us.score),
			x: centerX - scoreEdgeOffset,
			y: centerY,
			align: "right",
			sizePx: scoreSize,
			weight: SCORE_FONT_WEIGHT,
			color: colorOf(content.us.highlighted),
		},
		{
			text: ":",
			x: centerX,
			y: centerY,
			align: "center",
			sizePx: scoreSize,
			weight: SCORE_FONT_WEIGHT,
			color: PLAIN_COLOR,
		},
		{
			text: String(content.them.score),
			x: centerX + scoreEdgeOffset,
			y: centerY,
			align: "left",
			sizePx: scoreSize,
			weight: SCORE_FONT_WEIGHT,
			color: colorOf(content.them.highlighted),
		},
		{
			text: themLabel,
			x: centerX + labelEdgeOffset,
			y: centerY,
			align: "left",
			sizePx: labelSize,
			weight: LABEL_FONT_WEIGHT,
			color: PLAIN_COLOR,
		},
	);

	// 標記畫在標記槽內靠分數的一側；direction 為往畫面外側的方向（我方 -1、對方 +1）
	const addMarker = (side: OverlaySideContent, direction: 1 | -1): void => {
		const nearEdgeX = centerX + direction * markerEdgeOffset;
		if (side.marker === "winner") {
			scene.texts.push({
				text: content.winnerText,
				x: nearEdgeX,
				y: centerY,
				align: direction === -1 ? "right" : "left",
				sizePx: labelSize,
				weight: LABEL_FONT_WEIGHT,
				color: HIGHLIGHT_COLOR,
			});
			return;
		}
		if (side.marker === "none") return;
		const dotCount = side.marker === "serve2" ? 2 : 1;
		for (let index = 0; index < dotCount; index += 1) {
			scene.circles.push({
				cx: nearEdgeX + direction * (dotRadius + index * dotSpacing),
				cy: centerY,
				radius: dotRadius,
				color: HIGHLIGHT_COLOR,
			});
		}
	};
	addMarker(content.us, -1);
	addMarker(content.them, 1);

	return scene;
}
