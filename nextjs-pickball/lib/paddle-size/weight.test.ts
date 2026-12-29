import { describe, expect, it } from "vitest";
import { paddleWeights } from "@/data/guide/paddleWeights";
import { gramsToOunces, ouncesToGrams, WEIGHT_LIMITS, weightClassOf } from "./weight";

describe("球拍重量", () => {
	it("盎司取到小數一位，公克取整數", () => {
		expect(ouncesToGrams(8)).toBe(227);
		expect(ouncesToGrams(7.3)).toBe(207);
		expect(gramsToOunces(227)).toBe(8);
		expect(gramsToOunces(238)).toBe(8.4);
	});

	it("分級與指南的重量表相同", () => {
		expect(paddleWeights.map(({ range }) => range)).toEqual([
			`< ${WEIGHT_LIMITS.medium}g`,
			`${WEIGHT_LIMITS.medium}–${WEIGHT_LIMITS.heavy}g`,
			`> ${WEIGHT_LIMITS.heavy}g`,
		]);
		for (const [grams, expected] of [
			[206, "light"],
			[207, "medium"],
			[238, "medium"],
			[239, "heavy"],
		] as const) {
			expect(weightClassOf(grams), String(grams)).toBe(expected);
		}
	});

	it("不像球拍重量的數字沒有分級", () => {
		for (const grams of [139, 311, 0, Number.NaN]) expect(weightClassOf(grams), String(grams)).toBeNull();
	});
});
