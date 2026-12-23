import type { RandomSource } from "@/lib/quiz/shuffle";

/** 固定種子的亂數（mulberry32），同一個種子永遠得到同一串數字。 */
export function createSeededRandom(seed: number): RandomSource {
	let state = seed;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let value = Math.imul(state ^ (state >>> 15), 1 | state);
		value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
		return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
	};
}
