// 隊伍抽籤：整理隊名、隨機給號碼，再把賽程表的號碼換成隊名。

import { shuffleArray } from "@/lib/quiz/shuffle";
import { restingPlayers } from "@/lib/rotation/summary";
import { knockout, roundRobin } from "./schedule";

/** 值與賽程表頁的錨點相同。 */
export type TournamentFormat = "round-robin" | "knockout";

export const TEAM_LIMITS: Record<TournamentFormat, { min: number; max: number }> = {
	"round-robin": { min: 3, max: 8 },
	knockout: { min: 4, max: 16 },
};

/** 隊名，或前面某一場的勝者。 */
export type DrawSide = string | { winnerOf: number };

export interface DrawMatch {
	/** 只有單淘汰有場次編號，後面的輪次靠它指出對手。 */
	number?: number;
	sides: [DrawSide, DrawSide];
}

export interface DrawRound {
	matches: DrawMatch[];
	byes: string[];
}

/** 看得出是編號的寫法：keycap、圈號、括號包住的數字，以及「1.」「2、」「3)」「4：」；標點後緊接數字時是隊名（例如 3.5）。 */
const LEADING_NUMBER =
	/^(?:(?:[0-9]\uFE0F?\u20E3)+|\u{1F51F}|[①-⑳]|[(（]\s*[0-9０-９]{1,2}\s*[)）]|[0-9０-９]{1,2}\s*[.．。、)）:：](?![0-9０-９]))/u;
const NUMBER_AND_SPACE = /^([0-9０-９]{1,2})\s+/u;

/** 比對隊名用：只差全半形、大小寫或空白的名字，在場上分不出來。 */
function teamKey(name: string): string {
	return name.normalize("NFKC").toLowerCase().replace(/\s+/gu, "");
}

/** 第一個與前面重複的隊名；沒有重複時為 undefined。 */
export function findDuplicate(teams: readonly string[]): string | undefined {
	const keys = teams.map(teamKey);
	return teams.find((_, index) => keys.indexOf(keys[index]) !== index);
}

/** 一行一隊；從群組複製的名單常帶編號。 */
export function parseTeams(text: string): string[] {
	const lines = text
		.split("\n")
		.map((line) => line.trim().replace(LEADING_NUMBER, "").trim())
		.filter((name) => name !== "");
	// 「1 小明」與「7 號隊」寫法相同：整份從 1 連續編號，而且去掉後不會同名，才當成編號
	const isNumbered = lines.every(
		(line, index) => Number(NUMBER_AND_SPACE.exec(line)?.[1].normalize("NFKC")) === index + 1,
	);
	const names = lines.map((line) => line.replace(NUMBER_AND_SPACE, ""));
	return isNumbered && findDuplicate(names) === undefined ? names : lines;
}

/** 0 以上、小於 1 的亂數，來源為瀏覽器的密碼學亂數。 */
function cryptoRandom(): number {
	return crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
}

/** 隨機排列；第一個就是 1 號。 */
export function drawOrder(teams: readonly string[]): string[] {
	return shuffleArray(teams, cryptoRandom);
}

/** `order` 的第一個是 1 號，依此類推。 */
export function drawRounds(format: TournamentFormat, order: readonly string[]): DrawRound[] {
	const nameOf = (team: number) => order[team - 1];
	if (format === "round-robin") {
		return roundRobin(order.length).map((round) => ({
			matches: round.map(([a, b]) => ({ sides: [nameOf(a), nameOf(b)] })),
			byes: restingPlayers(order.length, round).map(nameOf),
		}));
	}
	return knockout(order.length).map((round, index) => {
		const playing = round.map(({ slots }) => slots.flatMap((slot) => ("team" in slot ? [slot.team] : [])));
		const toSide = (slot: (typeof round)[number]["slots"][number]): DrawSide =>
			"team" in slot ? nameOf(slot.team) : { winnerOf: slot.winnerOf };
		return {
			matches: round.map(({ number, slots: [upper, lower] }) => ({ number, sides: [toSide(upper), toSide(lower)] })),
			// 只有第一輪會輪空
			byes: index === 0 ? restingPlayers(order.length, playing).map(nameOf) : [],
		};
	});
}
