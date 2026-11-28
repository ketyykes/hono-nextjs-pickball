import { describe, it, expect } from "vitest";
import { shotTerms } from "./shotTerms";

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
});
