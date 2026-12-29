import { describe, expect, it } from "vitest";
import { BINGO_ITEMS } from "@/data/bingo";
import { CARD_CELLS, completedLines, drawCard } from "./card";

describe("賓果卡", () => {
	it("同一個種子得到同一張卡，格子不重複且都來自題目清單", () => {
		for (const seed of [0, 1, 12_345, 2 ** 32 - 1]) {
			const card = drawCard(seed);
			expect(card).toHaveLength(CARD_CELLS);
			expect(new Set(card).size).toBe(CARD_CELLS);
			expect(card.every((item) => BINGO_ITEMS.includes(item))).toBe(true);
			expect(drawCard(seed)).toEqual(card);
		}
		expect(drawCard(1)).not.toEqual(drawCard(2));
	});

	it("橫、直、斜都算一線，差一格不算", () => {
		const lines = [
			[4, 5, 6, 7],
			[2, 6, 10, 14],
			[0, 5, 10, 15],
			[3, 6, 9, 12],
		];
		for (const line of lines) {
			expect(completedLines(line)).toEqual([line]);
			expect(completedLines(line.slice(1))).toEqual([]);
		}
		// 不能跨列連成一線
		expect(completedLines([1, 2, 3, 4])).toEqual([]);
		expect(completedLines([...Array(CARD_CELLS).keys()])).toHaveLength(10);
	});
});
