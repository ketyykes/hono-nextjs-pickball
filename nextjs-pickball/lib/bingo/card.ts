import { BINGO_ITEMS, type BingoItem } from "@/data/bingo";
import { createSeededRandom, shuffleArray } from "@/lib/quiz/shuffle";

// 四乘四：五乘五在手機上每格太窄，字放不下
const SIZE = 4;
const INDICES = [...Array(SIZE).keys()];

export const CARD_CELLS = SIZE * SIZE;

const LINES: readonly (readonly number[])[] = [
	...INDICES.map((row) => INDICES.map((column) => row * SIZE + column)),
	...INDICES.map((column) => INDICES.map((row) => row * SIZE + column)),
	INDICES.map((index) => index * (SIZE + 1)),
	INDICES.map((index) => (index + 1) * (SIZE - 1)),
];

/** 同一個種子永遠得到同一張卡。 */
export function drawCard(seed: number): BingoItem[] {
	return shuffleArray(BINGO_ITEMS, createSeededRandom(seed)).slice(0, CARD_CELLS);
}

/** 已經連成的橫線、直線與斜線，每條為四個格子的位置。 */
export function completedLines(marked: readonly number[]): (readonly number[])[] {
	return LINES.filter((line) => line.every((cell) => marked.includes(cell)));
}
