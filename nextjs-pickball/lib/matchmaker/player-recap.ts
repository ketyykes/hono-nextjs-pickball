// 個人戰績圖片的統計。純函式，規則比照今日戰報：結果不帶強度、敗場與勝率，圖上才不可能出現。

import type { HistoryPlayer, MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import { MIN_LEADER_COUNT, isCloser, longestWinStreaks, sortByPlayedAt } from "./session-recap";
import type { RecapLeaders, RecapMatch, RecapPlayer } from "./session-recap";

/** `null` 的項目不列在圖上 */
export interface PlayerRecap {
	readonly player: RecapPlayer;
	/** 第一場與最後一場的對戰時間（ISO 8601） */
	readonly firstPlayedAt: string;
	readonly latestPlayedAt: string;
	readonly matchCount: number;
	readonly winCount: number;
	/** 所在隊伍的得分總和 */
	readonly pointCount: number;
	readonly longestWinStreak: number | null;
	readonly topPartners: RecapLeaders | null;
	/** 球員所在的隊伍一律在 teamA */
	readonly closestWin: RecapMatch | null;
}

function sideOf(entry: MatchHistoryEntry, playerId: string): "teamA" | "teamB" | null {
	if (entry.teamA.players.some(({ id }) => id === playerId)) return "teamA";
	if (entry.teamB.players.some(({ id }) => id === playerId)) return "teamB";
	return null;
}

export function computePlayerRecap(entries: readonly MatchHistoryEntry[], player: RecapPlayer): PlayerRecap {
	const sorted = sortByPlayedAt(entries);
	const matches = sorted.filter((entry) => sideOf(entry, player.id) !== null);
	const first = matches.at(0);
	const latest = matches.at(-1);
	if (first === undefined || latest === undefined) {
		throw new Error("Player recap needs at least one match");
	}

	// 由舊到新覆寫，留下最後一次的姓名；看全部紀錄而不只所選球員的場次，才會與統計表一致
	const names = new Map<string, string>();
	for (const { teamA, teamB } of sorted) {
		for (const { id, name } of [...teamA.players, ...teamB.players]) names.set(id, name);
	}
	// 所選球員用呼叫端給的姓名：名單內的人在統計表上是目前的姓名
	names.set(player.id, player.name);

	const partnerCounts = new Map<string, number>();
	let winCount = 0;
	let pointCount = 0;
	let closest: MatchHistoryEntry | null = null;

	for (const match of matches) {
		const side = sideOf(match, player.id) === "teamA" ? "teamA" : "teamB";
		pointCount += side === "teamA" ? match.scoreA : match.scoreB;
		if (match.winner === side) {
			winCount += 1;
			if (isCloser(match, closest)) closest = match;
		}
		for (const { id } of match[side].players) {
			if (id !== player.id) partnerCounts.set(id, (partnerCounts.get(id) ?? 0) + 1);
		}
	}

	const toPlayer = ({ id }: { id: string }): RecapPlayer => ({ id, name: names.get(id) ?? "" });
	const toPlayers = (players: readonly HistoryPlayer[]): RecapPlayer[] => players.map(toPlayer);

	const streak = longestWinStreaks(matches).get(player.id) ?? 0;
	const partnerCount = Math.max(0, ...partnerCounts.values());

	let closestWin: RecapMatch | null = null;
	if (closest !== null) {
		const { teamA, teamB, scoreA, scoreB } = closest;
		closestWin =
			sideOf(closest, player.id) === "teamA"
				? { teamA: toPlayers(teamA.players), teamB: toPlayers(teamB.players), scoreA, scoreB }
				: { teamA: toPlayers(teamB.players), teamB: toPlayers(teamA.players), scoreA: scoreB, scoreB: scoreA };
	}

	return {
		player,
		firstPlayedAt: first.playedAt,
		latestPlayedAt: latest.playedAt,
		matchCount: matches.length,
		winCount,
		pointCount,
		longestWinStreak: streak < MIN_LEADER_COUNT ? null : streak,
		topPartners:
			partnerCount < MIN_LEADER_COUNT
				? null
				: {
						count: partnerCount,
						holders: [...partnerCounts].filter(([, count]) => count === partnerCount).map(([id]) => [toPlayer({ id })]),
					},
		closestWin,
	};
}
