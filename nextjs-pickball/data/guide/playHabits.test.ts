import { describe, it, expect } from "vitest";
import { playHabits } from "./playHabits";

describe("playHabits", () => {
	it("該做與不該做各恰 10 條且組內不重複", () => {
		expect(playHabits.dos.length).toBe(10);
		expect(playHabits.donts.length).toBe(10);
		for (const habit of [...playHabits.dos, ...playHabits.donts]) {
			expect(habit.trim(), `條目「${habit}」`).not.toBe("");
		}
		expect(new Set(playHabits.dos).size).toBe(10);
		expect(new Set(playHabits.donts).size).toBe(10);
	});
});
