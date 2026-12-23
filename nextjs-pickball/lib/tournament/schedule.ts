/** 單淘汰對戰的一方：直接上場的隊伍，或前面某一場的勝者。 */
export type Slot = { team: number } | { winnerOf: number };

export interface KnockoutMatch {
	/** 全表連續編號，依序打不會等不到對手。 */
	number: number;
	/** 在該輪由上往下的位置（含輪空），從 0 開始，供排版對齊。 */
	position: number;
	slots: readonly [Slot, Slot];
}

/** 單淘汰由最後一輪往回數的輪次名稱（`tournament` namespace 的 key）。 */
export const KNOCKOUT_ROUNDS = ["final", "semifinals", "quarterfinals", "roundOf16"] as const;

/** 循環賽：每兩隊恰好交手一次。回傳各輪的對戰，隊數為奇數時每輪有一隊不在其中。 */
export function roundRobin(teams: number): number[][][] {
	// 1 號不動、其餘每輪轉一格；奇數隊補一個空位，對到空位的隊伍輪空
	const seats = Array.from({ length: teams + (teams % 2) }, (_, index) => index + 1);
	const rounds: number[][][] = [];
	for (let round = 1; round < seats.length; round += 1) {
		const pairs = seats
			.slice(0, seats.length / 2)
			.map((team, index) => [team, seats[seats.length - 1 - index]].sort((left, right) => left - right));
		rounds.push(pairs.filter(([, higher]) => higher <= teams));
		seats.splice(1, 0, ...seats.splice(-1));
	}
	return rounds;
}

/** 種子在對戰表由上往下的順序：相鄰兩個號碼的和固定，1 號與 2 號分在上下半區。 */
function seedOrder(size: number): number[] {
	let seeds = [1];
	while (seeds.length < size) {
		const sum = seeds.length * 2 + 1;
		seeds = seeds.flatMap((seed) => [seed, sum - seed]);
	}
	return seeds;
}

/** 單淘汰：回傳各輪的對戰。隊數不是 2 的次方時，號碼小的隊伍第一輪輪空。 */
export function knockout(teams: number): KnockoutMatch[][] {
	const size = 2 ** Math.ceil(Math.log2(teams));
	let entrants: (Slot | null)[] = seedOrder(size).map((team) => (team <= teams ? { team } : null));
	const rounds: KnockoutMatch[][] = [];
	let number = 0;
	while (entrants.length > 1) {
		const matches: KnockoutMatch[] = [];
		const next: (Slot | null)[] = [];
		for (let index = 0; index < entrants.length; index += 2) {
			const [upper, lower] = [entrants[index], entrants[index + 1]];
			if (upper && lower) {
				number += 1;
				matches.push({ number, position: index / 2, slots: [upper, lower] });
				next.push({ winnerOf: number });
			} else {
				next.push(upper ?? lower);
			}
		}
		rounds.push(matches);
		entrants = next;
	}
	return rounds;
}
