import { describe, expect, it } from "vitest";
import { restingPlayers } from "@/lib/rotation/summary";
import { knockout, roundRobin, type KnockoutMatch, type Slot } from "./schedule";

function range(from: number, to: number): number[] {
	return Array.from({ length: to - from + 1 }, (_, index) => from + index);
}

function teamsIn(slots: readonly Slot[]): number[] {
	return slots.flatMap((slot) => ("team" in slot ? [slot.team] : []));
}

function winnersIn(slots: readonly Slot[]): number[] {
	return slots.flatMap((slot) => ("winnerOf" in slot ? [slot.winnerOf] : []));
}

/** 從某一場往回追，所有可能打到這一場的隊伍 */
function reachableTeams(matches: readonly KnockoutMatch[], slot: Slot): number[] {
	if ("team" in slot) return [slot.team];
	return matches[slot.winnerOf - 1].slots.flatMap((source) => reachableTeams(matches, source));
}

describe("比賽賽程", () => {
	it("循環賽每兩隊恰好交手一次，奇數隊時每隊輪空一次", () => {
		for (const teams of range(3, 8)) {
			const rounds = roundRobin(teams);
			const isOdd = teams % 2 === 1;
			expect(rounds, `${teams} 隊`).toHaveLength(isOdd ? teams : teams - 1);

			const pairings = rounds.flat().map(([a, b]) => `${a}-${b}`);
			const everyPair = range(1, teams).flatMap((a) => range(a + 1, teams).map((b) => `${a}-${b}`));
			expect([...pairings].sort(), `${teams} 隊`).toEqual([...everyPair].sort());

			for (const round of rounds) {
				expect(new Set(round.flat()).size, `${teams} 隊`).toBe(round.length * 2);
				expect(round, `${teams} 隊`).toHaveLength(Math.floor(teams / 2));
			}
			const byes = rounds.flatMap((round) => restingPlayers(teams, round));
			expect(byes.sort((a, b) => a - b), `${teams} 隊`).toEqual(isOdd ? range(1, teams) : []);
		}
	});

	it("單淘汰每隊一個起點，每場勝者恰好進入後面的一場", () => {
		for (const teams of range(4, 16)) {
			const rounds = knockout(teams);
			const matches = rounds.flat();
			expect(matches.map(({ number }) => number), `${teams} 隊`).toEqual(range(1, teams - 1));
			expect(rounds.at(-1), `${teams} 隊`).toHaveLength(1);

			const slots = matches.flatMap((match) => match.slots);
			expect(teamsIn(slots).sort((a, b) => a - b), `${teams} 隊`).toEqual(range(1, teams));
			expect(winnersIn(slots).sort((a, b) => a - b), `${teams} 隊`).toEqual(range(1, teams - 2));
			for (const match of matches) {
				for (const source of winnersIn(match.slots)) expect(source).toBeLessThan(match.number);
			}
		}
	});

	it("單淘汰由號碼小的隊伍輪空，1 號與 2 號決賽才會相遇", () => {
		for (const teams of range(4, 16)) {
			const size = [4, 8, 16].find((candidate) => candidate >= teams)!;
			const rounds = knockout(teams);
			const matches = rounds.flat();
			const starters = rounds[0].map((match) => teamsIn(match.slots));
			const byes = range(1, teams).filter((team) => !starters.flat().includes(team));
			expect(byes, `${teams} 隊`).toEqual(range(1, size - teams));
			for (const [a, b] of starters) expect(a + b, `${teams} 隊`).toBe(size + 1);

			const sides = matches.at(-1)!.slots.map((slot) => reachableTeams(matches, slot));
			expect(sides[0], `${teams} 隊`).toContain(1);
			expect(sides[1], `${teams} 隊`).toContain(2);
		}

		expect(knockout(5)).toEqual([
			[{ number: 1, position: 1, slots: [{ team: 4 }, { team: 5 }] }],
			[
				{ number: 2, position: 0, slots: [{ team: 1 }, { winnerOf: 1 }] },
				{ number: 3, position: 1, slots: [{ team: 2 }, { team: 3 }] },
			],
			[{ number: 4, position: 0, slots: [{ winnerOf: 2 }, { winnerOf: 3 }] }],
		]);
		expect(knockout(8).map((round) => round.map(({ slots }) => slots))).toEqual([
			[
				[{ team: 1 }, { team: 8 }],
				[{ team: 4 }, { team: 5 }],
				[{ team: 2 }, { team: 7 }],
				[{ team: 3 }, { team: 6 }],
			],
			[
				[{ winnerOf: 1 }, { winnerOf: 2 }],
				[{ winnerOf: 3 }, { winnerOf: 4 }],
			],
			[[{ winnerOf: 5 }, { winnerOf: 6 }]],
		]);
	});
});
