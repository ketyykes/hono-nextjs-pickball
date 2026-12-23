import type { LiveBoard } from "@pickball/core/api/live-board";

type Outlook = LiveBoard["nextUp"][number]["outlook"];

/** 本輪的狀況：在場上（partners、opponents 為看板內序號）、休息，或本輪產生後才加入。 */
export type MyRound =
	| { kind: "court"; courtNumber: number; completed: boolean; partners: number[]; opponents: number[] }
	| { kind: "resting" }
	| { kind: "none" };

export type MyStatus =
	| { kind: "missing" }
	// 看板沒有公開 id，同名就分不出是哪一位；寧可不判定，也不要指到別人的場地
	| { kind: "duplicate"; count: number }
	| { kind: "found"; index: number; round: MyRound; outlook: Outlook | null };

/** 可選的名字，依看板順序；同名只列一次。 */
export function selectableNames(board: LiveBoard): string[] {
	const names = board.players.flatMap(({ name }) => (name ? [name] : []));
	return [...new Set(names)];
}

function findRound(round: NonNullable<LiveBoard["round"]>, index: number): MyRound {
	for (const match of round.matches) {
		const side = match.teams.findIndex((team) => team.includes(index));
		if (side === -1) continue;
		return {
			kind: "court",
			courtNumber: match.courtNumber,
			completed: match.status === "completed",
			partners: match.teams[side].filter((player) => player !== index),
			opponents: match.teams[1 - side],
		};
	}
	return { kind: round.resting.includes(index) ? "resting" : "none" };
}

/** 以名字在看板上找出自己；只讀已公開的欄位。 */
export function findMyStatus(board: LiveBoard, round: NonNullable<LiveBoard["round"]>, name: string): MyStatus {
	const matches = board.players.flatMap((player, index) => (player.name === name ? [index] : []));
	if (matches.length === 0) return { kind: "missing" };
	if (matches.length > 1) return { kind: "duplicate", count: matches.length };
	const [index] = matches;
	const tier = board.nextUp.find(({ players }) => players.includes(index));
	return { kind: "found", index, round: findRound(round, index), outlook: tier?.outlook ?? null };
}
