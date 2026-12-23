// 表是固定資料，品質只能靠這裡逐張驗證；統計刻意不使用 lib/rotation/summary.ts，才不會用同一份程式驗證自己。
import { describe, expect, it } from "vitest";
import { ROTATION_TABLES } from "./tables";

function numbersUpTo(count: number): number[] {
	return Array.from({ length: count }, (_, index) => index + 1);
}

const TABLES = ROTATION_TABLES.map((table) => ({ ...table, label: `${table.players} 人 ${table.courts} 面` }));

describe("雙打輪轉表", () => {
	it("收錄 5 至 16 人的表，每一輪人數正確且沒有人重複上場", () => {
		expect(TABLES.map(({ players, courts, rounds }) => [players, courts, rounds.length])).toEqual([
			[5, 1, 5],
			[6, 1, 6],
			[7, 1, 7],
			[8, 1, 8],
			[8, 2, 7],
			[9, 2, 9],
			[10, 2, 10],
			[11, 2, 11],
			[12, 2, 9],
			[12, 3, 9],
			[13, 3, 13],
			[14, 3, 7],
			[15, 3, 10],
			[16, 3, 8],
			[16, 4, 8],
		]);
		for (const { label, players, courts, rounds } of TABLES) {
			for (const [index, round] of rounds.entries()) {
				const where = `${label} 第 ${index + 1} 輪`;
				expect(round.map((match) => match.length), where).toEqual(new Array(courts).fill(4));
				const playing = round.flat();
				expect(new Set(playing).size, where).toBe(playing.length);
				expect(playing.filter((player) => !numbersUpTo(players).includes(player)), where).toEqual([]);
			}
		}
	});

	it("不論打到第幾輪，上場數最多差 1，打完整張表則相同", () => {
		for (const { label, players, rounds } of TABLES) {
			const games = new Map(numbersUpTo(players).map((player) => [player, 0]));
			let gap = 0;
			for (const [index, round] of rounds.entries()) {
				for (const player of round.flat()) games.set(player, games.get(player)! + 1);
				gap = Math.max(...games.values()) - Math.min(...games.values());
				expect(gap, `${label} 第 ${index + 1} 輪`).toBeLessThanOrEqual(1);
			}
			expect(gap, label).toBe(0);
		}
	});

	it("搭檔不重複，同一對手最多三次", () => {
		for (const { label, rounds } of TABLES) {
			const partners: string[] = [];
			const opponents: string[] = [];
			for (const [a1, a2, b1, b2] of rounds.flat()) {
				partners.push(...[[a1, a2], [b1, b2]].map((pair) => pair.sort().join()));
				opponents.push(...[[a1, b1], [a1, b2], [a2, b1], [a2, b2]].map((pair) => pair.sort().join()));
			}
			expect(new Set(partners).size, label).toBe(partners.length);
			const mostMeetings = Math.max(...opponents.map((pair) => opponents.filter((other) => other === pair).length));
			expect(mostMeetings, label).toBeLessThanOrEqual(3);
		}
	});

	it("同樣四個人不會再次同場", () => {
		for (const { label, rounds } of TABLES) {
			const groups = rounds.flat().map((match) => [...match].sort((left, right) => left - right).join());
			expect(groups.filter((group, index) => groups.indexOf(group) !== index), label).toEqual([]);
		}
	});

	it("沒有人連續休息，8 人 1 面場地最多連續兩輪", () => {
		for (const { label, players, courts, rounds } of TABLES) {
			const limit = players === 8 && courts === 1 ? 2 : 1;
			for (let start = 0; start + limit < rounds.length; start += 1) {
				const playing = new Set(rounds.slice(start, start + limit + 1).flat(2));
				expect(numbersUpTo(players).filter((player) => !playing.has(player)), `${label} 第 ${start + 1} 輪起`).toEqual([]);
			}
		}
	});
});
