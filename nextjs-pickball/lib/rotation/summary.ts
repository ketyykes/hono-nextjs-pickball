import type { RotationTable } from "@/data/rotation/tables";

export interface RotationSummary {
	/** 打完整張表時每人的上場數；所有表都是每人相同。 */
	gamesPerPlayer: number;
	/** 同一對球員最多當幾次對手。 */
	maxOpponentMeetings: number;
	maxConsecutiveRests: number;
	/** 整張表都沒有同場過（不論搭檔或對手）的球員對數。 */
	pairsNeverTogether: number;
}

/** 這一輪沒上場的號碼，由小到大。 */
export function restingPlayers(players: number, round: readonly (readonly number[])[]): number[] {
	const playing = new Set(round.flat());
	return Array.from({ length: players }, (_, index) => index + 1).filter((player) => !playing.has(player));
}

/** 兩個號碼不論先後都得到同一個 key。 */
function pairKey(left: number, right: number): string {
	return left < right ? `${left}-${right}` : `${right}-${left}`;
}

export function summarizeRotation({ players, rounds }: RotationTable): RotationSummary {
	const meetings = new Map<string, number>();
	const pairsTogether = new Set<string>();
	const restStreaks = new Array<number>(players + 1).fill(0);
	let maxConsecutiveRests = 0;
	for (const round of rounds) {
		for (const [a1, a2, b1, b2] of round) {
			pairsTogether.add(pairKey(a1, a2)).add(pairKey(b1, b2));
			for (const key of [pairKey(a1, b1), pairKey(a1, b2), pairKey(a2, b1), pairKey(a2, b2)]) {
				pairsTogether.add(key);
				meetings.set(key, (meetings.get(key) ?? 0) + 1);
			}
		}
		const resting = new Set(restingPlayers(players, round));
		for (let player = 1; player <= players; player += 1) {
			restStreaks[player] = resting.has(player) ? restStreaks[player] + 1 : 0;
			maxConsecutiveRests = Math.max(maxConsecutiveRests, restStreaks[player]);
		}
	}
	return {
		gamesPerPlayer: rounds.flat(2).filter((player) => player === 1).length,
		maxOpponentMeetings: Math.max(...meetings.values()),
		maxConsecutiveRests,
		pairsNeverTogether: (players * (players - 1)) / 2 - pairsTogether.size,
	};
}
