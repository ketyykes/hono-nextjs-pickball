import { describe, it, expect } from "vitest";

import { addPlayer, togglePlayerActive } from "./roster";
import { applyRosterImport } from "./roster-csv";
import type { ParseRosterCsvResult } from "./roster-csv";
import type { Player } from "@pickball/core/matchmaker/types";

const NOW = "2026-08-15T00:00:00.000Z";

function makePlayer(id: string, overrides: Partial<Player> = {}): Player {
	return {
		id,
		name: `球員${id}`,
		gender: "male",
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating: 3,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: NOW,
		...overrides,
	};
}

describe("名單的休息次數基準", () => {
	it("addPlayer 的休息次數取出場中參賽者休息次數的最小值", () => {
		const roster = [
			makePlayer("p1", { restCount: 4 }),
			makePlayer("p2", { restCount: 6 }),
			makePlayer("p3", { restCount: 1, isActive: false }),
		];

		const result = addPlayer(roster, { name: "新人", gender: "female", rating: 3 }, { id: "p4", now: NOW });

		expect(result).toHaveLength(4);
		expect(result[3]).toMatchObject({ id: "p4", restCount: 4, gamesPlayed: 0, isActive: true });
		expect(result.slice(0, 3)).toEqual(roster);
	});

	it("名單只有暫停出場者時 addPlayer 的休息次數為 0", () => {
		const roster = [makePlayer("p1", { restCount: 5, isActive: false })];

		const result = addPlayer(roster, { name: "新人", gender: "female", rating: 3 }, { id: "p2", now: NOW });

		expect(result[1].restCount).toBe(0);
	});

	it("CSV 匯入的新參賽者休息次數取出場中參賽者的最小值", () => {
		const roster = [makePlayer("p1", { restCount: 3 }), makePlayer("p2", { restCount: 7 })];
		const parsed: Extract<ParseRosterCsvResult, { ok: true }> = {
			ok: true,
			rows: [
				{ name: "甲", gender: "male", rating: 4 },
				{ name: "乙", gender: "female", rating: 5 },
			],
			errors: [],
		};

		const result = applyRosterImport(roster, parsed, { ids: ["n1", "n2"], now: NOW });

		expect(result.map((p) => [p.id, p.restCount])).toEqual([
			["p1", 3],
			["p2", 7],
			["n1", 3],
			["n2", 3],
		]);
		expect(result.slice(0, 2)).toEqual(roster);
	});

	it("togglePlayerActive 恢復出場時休息次數提升到其他出場中參賽者的最小值", () => {
		const roster = [
			makePlayer("p1", { restCount: 1, isActive: false }),
			makePlayer("p2", { restCount: 4 }),
			makePlayer("p3", { restCount: 6 }),
			makePlayer("p4", { restCount: 0, isActive: false }),
		];

		const result = togglePlayerActive(roster, "p1");

		expect(result[0]).toMatchObject({ id: "p1", isActive: true, restCount: 4 });
		expect(result.slice(1)).toEqual(roster.slice(1));
	});

	it("togglePlayerActive 恢復出場時本人休息次數較高則保留", () => {
		const roster = [makePlayer("p1", { restCount: 5, isActive: false }), makePlayer("p2", { restCount: 2 })];

		const result = togglePlayerActive(roster, "p1");

		expect(result[0]).toMatchObject({ id: "p1", isActive: true, restCount: 5 });
	});
});
