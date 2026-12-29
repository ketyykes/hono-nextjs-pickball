import { knockout, roundRobin } from "./schedule";

export type TournamentFormat = "roundRobin" | "knockout";

/** 兩種賽制各有賽程表的隊數 */
export const TEAM_COUNTS: Record<TournamentFormat, readonly number[]> = {
	roundRobin: [3, 4, 5, 6, 7, 8],
	knockout: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
};

interface DurationInput {
	format: TournamentFormat;
	teams: number;
	courts: number;
	minutesPerMatch: number;
}

/** 照賽程表打的總場數與總時間：一輪的場次分批用完場地，打完才換下一輪。 */
export function estimateDuration({ format, teams, courts, minutesPerMatch }: DurationInput) {
	const rounds: readonly (readonly unknown[])[] = format === "roundRobin" ? roundRobin(teams) : knockout(teams);
	const batches = rounds.reduce((total, round) => total + Math.ceil(round.length / courts), 0);
	return { matches: rounds.flat().length, minutes: batches * minutesPerMatch };
}
