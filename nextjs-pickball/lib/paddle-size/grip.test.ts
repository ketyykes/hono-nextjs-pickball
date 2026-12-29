import { describe, expect, it } from "vitest";
import { gripFor, GRIP_SIZES } from "./grip";

describe("握把尺寸", () => {
	it("公分數由英吋換算，取到小數一位", () => {
		expect(GRIP_SIZES.map(({ inches, cm }) => [inches, cm])).toEqual([
			[4, 10.2],
			[4.25, 10.8],
			[4.5, 11.4],
		]);
	});

	it("取不超過量到長度的最大尺寸，剛好相同時就是那一個", () => {
		for (const [length, inches, fit] of [
			[10.2, 4, "exact"],
			[10.7, 4, "between"],
			[10.8, 4.25, "exact"],
			[11.3, 4.25, "between"],
			[11.4, 4.5, "exact"],
			// 比最大的還大時沒有更大的可選，不算介於兩者之間
			[12.5, 4.5, "exact"],
			[9.5, 4, "smallest"],
		] as const) {
			expect(gripFor(length), String(length)).toEqual({ size: expect.objectContaining({ inches }), fit });
		}
	});

	it("不像手掌長度的數字沒有結果", () => {
		for (const length of [6.9, 15.1, 0, -10, Number.NaN]) expect(gripFor(length), String(length)).toBeNull();
		expect(gripFor(7)).not.toBeNull();
		expect(gripFor(15)).not.toBeNull();
	});
});
