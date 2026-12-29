// 賓果卡只存在這台裝置；儲存不可用時仍可玩，只是重新開啟會換一張卡。
import { CARD_CELLS } from "./card";

export const BINGO_STORAGE_KEY = "bingo:card:v1";

export interface BingoState {
	/** 決定卡片內容的種子，0 以上、小於 2 的 32 次方 */
	seed: number;
	/** 已做記號的格子位置，不重複 */
	marked: readonly number[];
}

const isIntegerBelow = (value: unknown, limit: number): value is number =>
	typeof value === "number" && Number.isInteger(value) && value >= 0 && value < limit;

function isBingoState(value: unknown): value is BingoState {
	if (typeof value !== "object" || value === null) return false;
	const { seed, marked } = value as Partial<Record<keyof BingoState, unknown>>;
	return (
		isIntegerBelow(seed, 2 ** 32) &&
		Array.isArray(marked) &&
		marked.every((cell) => isIntegerBelow(cell, CARD_CELLS)) &&
		new Set(marked).size === marked.length
	);
}

export function loadBingo(): BingoState | null {
	try {
		const parsed: unknown = JSON.parse(localStorage.getItem(BINGO_STORAGE_KEY) ?? "null");
		return isBingoState(parsed) ? parsed : null;
	} catch {
		return null;
	}
}

export function saveBingo(state: BingoState): void {
	try {
		localStorage.setItem(BINGO_STORAGE_KEY, JSON.stringify(state));
	} catch {
		// 無痕模式或儲存空間被禁用時只是不保存
	}
}
