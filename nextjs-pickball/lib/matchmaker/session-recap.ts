// 今日戰報的統計。純函式：只看傳入的紀錄，不讀時鐘與儲存空間；結果不帶強度分數，圖上才不可能出現。

import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";

/** 勝負類項目的最低出場數；場次太少時幾場的結果沒有代表性 */
const MIN_MATCHES_FOR_WIN_STREAK = 5;
/** 各項最高值至少要 2 才列出：最高只有 1 時幾乎人人並列 */
export const MIN_LEADER_COUNT = 2;

export interface RecapPlayer {
	readonly id: string;
	readonly name: string;
}

export interface RecapMatch {
	readonly teamA: readonly RecapPlayer[];
	readonly teamB: readonly RecapPlayer[];
	readonly scoreA: number;
	readonly scoreB: number;
}

/** 某一項的最高值與所有並列者；一個並列者是一位球員，或一組搭檔兩人。 */
export interface RecapLeaders {
	readonly count: number;
	readonly holders: readonly (readonly RecapPlayer[])[];
}

/** `null` 的項目不列在圖上 */
export interface SessionRecap {
	/** 最後一場的對戰時間（ISO 8601）；圖片與檔名的日期都取自這裡 */
	readonly latestPlayedAt: string;
	readonly matchCount: number;
	readonly playerCount: number;
	readonly pointCount: number;
	readonly closestMatch: RecapMatch | null;
	readonly longestWinStreak: RecapLeaders | null;
	readonly mostPlayed: RecapLeaders | null;
	readonly topPartners: RecapLeaders | null;
}

interface Tally {
	readonly playerIds: readonly string[];
	count: number;
}

function addOne(tallies: Map<string, Tally>, playerIds: readonly string[]): void {
	// 搭檔不分先後，排序後才會是同一個 key
	const key = JSON.stringify([...playerIds].sort());
	const tally = tallies.get(key);
	if (tally === undefined) {
		tallies.set(key, { playerIds, count: 1 });
	} else {
		tally.count += 1;
	}
}

/** 由舊到新；同一時間的紀錄依 matchId 排序，結果才不受傳入順序影響。 */
export function sortByPlayedAt(entries: readonly MatchHistoryEntry[]): MatchHistoryEntry[] {
	return [...entries].sort((a, b) => {
		const difference = Date.parse(a.playedAt) - Date.parse(b.playedAt);
		if (difference !== 0) return difference;
		return a.matchId < b.matchId ? -1 : 1;
	});
}

/** 分差較小者優先，同分差取總分較高者，再相同取較晚者（呼叫端由舊到新傳入）。0 比 0 沒有真的打，不算。 */
export function isCloser(candidate: MatchHistoryEntry, current: MatchHistoryEntry | null): boolean {
	const total = candidate.scoreA + candidate.scoreB;
	if (total === 0) return false;
	if (current === null) return true;
	const margin = Math.abs(candidate.scoreA - candidate.scoreB);
	const currentMargin = Math.abs(current.scoreA - current.scoreB);
	if (margin !== currentMargin) return margin < currentMargin;
	return total >= current.scoreA + current.scoreB;
}

/** 每位球員最長的連續勝場；平手與落敗都會中斷。 */
export function longestWinStreaks(matches: readonly MatchHistoryEntry[]): Map<string, number> {
	const current = new Map<string, number>();
	const longest = new Map<string, number>();
	for (const match of matches) {
		for (const side of ["teamA", "teamB"] as const) {
			for (const player of match[side].players) {
				const streak = match.winner === side ? (current.get(player.id) ?? 0) + 1 : 0;
				current.set(player.id, streak);
				longest.set(player.id, Math.max(longest.get(player.id) ?? 0, streak));
			}
		}
	}
	return longest;
}

export function computeSessionRecap(entries: readonly MatchHistoryEntry[]): SessionRecap {
	const matches = sortByPlayedAt(entries);
	const latest = matches.at(-1);
	if (latest === undefined) {
		throw new Error("Session recap needs at least one match");
	}

	// 同一人當天改名時，由舊到新覆寫，留下最後一次的姓名
	const names = new Map<string, string>();
	const played = new Map<string, Tally>();
	const partners = new Map<string, Tally>();
	let pointCount = 0;
	let closest: MatchHistoryEntry | null = null;

	for (const match of matches) {
		pointCount += match.scoreA + match.scoreB;
		if (isCloser(match, closest)) closest = match;
		for (const team of [match.teamA, match.teamB]) {
			for (const player of team.players) {
				names.set(player.id, player.name);
				addOne(played, [player.id]);
			}
			if (match.format === "doubles" && team.players.length === 2) {
				addOne(partners, team.players.map((player) => player.id));
			}
		}
	}

	const streaks = longestWinStreaks(matches);
	const streakTallies = [...played.values()]
		.filter((tally) => tally.count >= MIN_MATCHES_FOR_WIN_STREAK)
		.map(({ playerIds }) => ({ playerIds, count: streaks.get(playerIds[0]) ?? 0 }));

	const toPlayers = (playerIds: readonly string[]): RecapPlayer[] =>
		playerIds.map((id) => ({ id, name: names.get(id) ?? "" }));

	const leadersOf = (tallies: readonly Tally[]): RecapLeaders | null => {
		const count = Math.max(0, ...tallies.map((tally) => tally.count));
		if (count < MIN_LEADER_COUNT) return null;
		return {
			count,
			holders: tallies.filter((tally) => tally.count === count).map((tally) => toPlayers(tally.playerIds)),
		};
	};

	return {
		latestPlayedAt: latest.playedAt,
		matchCount: matches.length,
		playerCount: names.size,
		pointCount,
		closestMatch:
			closest === null
				? null
				: {
						teamA: toPlayers(closest.teamA.players.map((player) => player.id)),
						teamB: toPlayers(closest.teamB.players.map((player) => player.id)),
						scoreA: closest.scoreA,
						scoreB: closest.scoreB,
					},
		longestWinStreak: leadersOf(streakTallies),
		mostPlayed: leadersOf([...played.values()]),
		topPartners: leadersOf([...partners.values()]),
	};
}

function pad(value: number): string {
	return String(value).padStart(2, "0");
}

/** 檔名日期採裝置時區，與圖上的日期一致。 */
export function recapFileName(latestPlayedAt: string): string {
	const date = new Date(latestPlayedAt);
	return `pickleball-recap-${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}.png`;
}
