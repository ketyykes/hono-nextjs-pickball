import { describe, it, expect } from "vitest";
import { shotTerms } from "./shotTerms";
import { playHabits } from "./playHabits";
import { skillLevels } from "./skillLevels";

function collectStrings(value: unknown): string[] {
	if (typeof value === "string") {
		return [value];
	}
	if (Array.isArray(value)) {
		return value.flatMap(collectStrings);
	}
	if (typeof value === "object" && value !== null) {
		return Object.values(value).flatMap(collectStrings);
	}
	return [];
}

describe("shotTerms", () => {
	it("擊球術語恰為 10 則且依指定順序，每則含中文名稱與說明", () => {
		expect(shotTerms.length).toBe(10);
		expect(shotTerms.map((term) => term.english)).toEqual([
			"Volley",
			"Dink",
			"Drop Shot",
			"Lob",
			"Smash",
			"Drive",
			"Third Shot Drop",
			"Groundstroke",
			"Topspin",
			"Backspin",
		]);
		for (const term of shotTerms) {
			expect(term.chinese.trim()).not.toBe("");
			expect(term.description.trim()).not.toBe("");
		}
	});

	// regression guard：三個資料檔建立後才補上，加入時即為綠燈
	it("Part 03 資料檔中的 Kitchen 皆以廚房（Kitchen）呈現", () => {
		const allStrings = collectStrings([shotTerms, playHabits, skillLevels]);
		let kitchenCount = 0;
		for (const text of allStrings) {
			let index = text.indexOf("Kitchen");
			while (index !== -1) {
				kitchenCount += 1;
				expect(text.slice(Math.max(0, index - 3), index)).toBe("廚房（");
				index = text.indexOf("Kitchen", index + 1);
			}
		}
		expect(kitchenCount).toBeGreaterThan(0);
	});
});
