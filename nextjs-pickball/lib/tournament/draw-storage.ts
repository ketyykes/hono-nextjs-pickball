// 抽籤的隊名與最近一次結果：只存在這台裝置，重新整理後不必重抽。
import { TEAM_LIMITS, type TournamentFormat } from "./draw";

export const TEAM_DRAW_KEY = "tournament-draw:v1";

export interface DrawResult {
	format: TournamentFormat;
	/** 第一個是 1 號。 */
	order: string[];
	/** 同樣的隊伍與賽制抽了第幾次。 */
	count: number;
}

export interface TeamDrawState {
	text: string;
	format: TournamentFormat;
	result: DrawResult | null;
}

export const EMPTY_DRAW: TeamDrawState = { text: "", format: "round-robin", result: null };

function isFormat(value: unknown): value is TournamentFormat {
	return typeof value === "string" && Object.hasOwn(TEAM_LIMITS, value);
}

function toResult(value: unknown): DrawResult | null {
	if (typeof value !== "object" || value === null) return null;
	const { format, order, count } = value as Partial<Record<keyof DrawResult, unknown>>;
	if (!isFormat(format) || !Array.isArray(order)) return null;
	const { min, max } = TEAM_LIMITS[format];
	const isOrderValid =
		order.length >= min && order.length <= max && order.every((name): name is string => typeof name === "string");
	if (!isOrderValid || typeof count !== "number" || !Number.isInteger(count) || count < 1) return null;
	return { format, order, count };
}

export function loadDraw(): TeamDrawState {
	try {
		const stored: unknown = JSON.parse(localStorage.getItem(TEAM_DRAW_KEY) ?? "null");
		if (typeof stored !== "object" || stored === null) return EMPTY_DRAW;
		const { text, format, result } = stored as Partial<Record<keyof TeamDrawState, unknown>>;
		return {
			text: typeof text === "string" ? text : EMPTY_DRAW.text,
			format: isFormat(format) ? format : EMPTY_DRAW.format,
			result: toResult(result),
		};
	} catch {
		return EMPTY_DRAW;
	}
}

export function saveDraw(state: TeamDrawState): void {
	try {
		localStorage.setItem(TEAM_DRAW_KEY, JSON.stringify(state));
	} catch {
		// 無痕模式或儲存空間被禁用時只是重新整理後要重抽，不影響這次使用
	}
}
