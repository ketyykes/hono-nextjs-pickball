import { afterEach, describe, expect, it, vi } from "vitest";
import { EMPTY_DRAW, loadDraw, saveDraw, TEAM_DRAW_KEY, type TeamDrawState } from "./draw-storage";

describe("抽籤內容的保存", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		localStorage.clear();
	});

	it("還原上次的隊名與結果，內容損壞時以空白開始", () => {
		expect(loadDraw()).toEqual(EMPTY_DRAW);
		const saved: TeamDrawState = {
			text: "A\nB\nC\nD",
			format: "knockout",
			result: { format: "round-robin", order: ["C", "A", "B"], count: 2 },
		};
		saveDraw(saved);
		expect(loadDraw()).toEqual(saved);

		for (const broken of ["{", "null", "[]", '"text"']) {
			localStorage.setItem(TEAM_DRAW_KEY, broken);
			expect(loadDraw(), broken).toEqual(EMPTY_DRAW);
		}
		for (const result of [
			null,
			"A",
			{ format: "league", order: ["A", "B", "C"], count: 1 },
			{ format: "round-robin", order: ["A", "B"], count: 1 },
			{ format: "knockout", order: ["A", "B", "C"], count: 1 },
			{ format: "round-robin", order: ["A", "B", 3], count: 1 },
			{ format: "round-robin", order: "ABC", count: 1 },
			{ format: "round-robin", order: ["A", "B", "C"], count: 0 },
			{ format: "round-robin", order: ["A", "B", "C"], count: 1.5 },
		]) {
			localStorage.setItem(TEAM_DRAW_KEY, JSON.stringify({ text: "A", format: "knockout", result }));
			expect(loadDraw(), JSON.stringify(result)).toEqual({ text: "A", format: "knockout", result: null });
		}
		localStorage.setItem(TEAM_DRAW_KEY, JSON.stringify({ text: 1, format: "league" }));
		expect(loadDraw()).toEqual(EMPTY_DRAW);

		const blocked = () => {
			throw new Error("blocked");
		};
		vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, clear: () => {} });
		expect(loadDraw()).toEqual(EMPTY_DRAW);
		expect(() => saveDraw(saved)).not.toThrow();
	});
});
