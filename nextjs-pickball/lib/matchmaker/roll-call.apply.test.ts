import { describe, expect, it } from "vitest";
import { applyRollCallChanges, type RollCallChanges } from "./roll-call";

describe("套用點名的變更", () => {
	it("先依序套用狀態變更，再依序新增參賽者", () => {
		const changes: RollCallChanges = {
			updates: [
				{ id: "p1", patch: { isActive: true, restCount: 3 } },
				{ id: "p2", patch: { isActive: false } },
			],
			additions: [
				{ name: "甲", gender: "other", rating: 3 },
				{ name: "乙", gender: "other", rating: 3 },
			],
		};
		const calls: unknown[] = [];

		applyRollCallChanges(changes, {
			updatePlayer: (id, patch) => calls.push(["update", id, patch]),
			addPlayer: (input) => calls.push(["add", input]),
		});

		expect(calls).toEqual([
			["update", "p1", changes.updates[0].patch],
			["update", "p2", changes.updates[1].patch],
			["add", changes.additions[0]],
			["add", changes.additions[1]],
		]);
	});
});
