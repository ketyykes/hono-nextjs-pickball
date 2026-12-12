// 公開看板的投影：把內部名單與回合轉成只含白名單欄位的唯讀看板。
// 純函式、不修改輸入；輸出逐欄建構，不展開任何內部物件，新增的內部欄位因此不會自動外露。

import { countPlaying } from "./candidates";
import type { LiveBoard } from "../api/live-board";
import type { Round } from "./round-types";
import type { Player } from "./types";

export interface ProjectLiveBoardInput {
	readonly players: readonly Player[];
	readonly round: Round | null;
	/** 分享的到期時間（ISO 字串）。 */
	readonly expiresAt: string;
}

type LiveBoardPlayer = LiveBoard["players"][number];
type NextUpTier = LiveBoard["nextUp"][number];

const LEFT_ROSTER_PLAYER: LiveBoardPlayer = { name: null, colorFrom: null, colorTo: null };

// 本輪引用到的參賽者 id，依出現順序（場地由小到大、A 隊、B 隊、最後是休息名單）。
function roundPlayerIds(round: Round): string[] {
	return [
		...round.matches.flatMap((match) => match.teams.flatMap((team) => team.playerIds)),
		...round.restingPlayerIds,
	];
}

// 看板內的參賽者表與 id → 序號的對照。名單中「出場中」或「出現在本輪」者依名單順序排列，
// 本輪引用但已不在名單者附加在末端；暫停出場且不在本輪者不輸出。
function buildPlayerTable(players: readonly Player[], round: Round | null): {
	readonly table: LiveBoardPlayer[];
	readonly indexById: ReadonlyMap<string, number>;
} {
	const roundIds = round === null ? [] : roundPlayerIds(round);
	const referenced = new Set(roundIds);
	const table: LiveBoardPlayer[] = [];
	const indexById = new Map<string, number>();

	const rosterIds = new Set<string>();
	for (const player of players) {
		rosterIds.add(player.id);
		if (player.isActive || referenced.has(player.id)) {
			indexById.set(player.id, table.length);
			table.push({ name: player.name, colorFrom: player.colorFrom, colorTo: player.colorTo });
		}
	}

	for (const id of roundIds) {
		if (!rosterIds.has(id) && !indexById.has(id)) {
			indexById.set(id, table.length);
			table.push(LEFT_ROSTER_PLAYER);
		}
	}

	return { table, indexById };
}

// 下一輪預估的分層：只取出場中的參賽者，依目前休息次數由多到少分層（同次數同層）。
// 實際選人的排序是「休息次數遞減 → 強度分數遞減」；這裡只取第一鍵，層內維持名單順序，
// 因為照實輸出層內順序等於公布強度排名。
// 用目前（尚未結算）的休息次數與 createRound 一致：上一輪的休息者要到產生新一輪時才加 1。
function buildTiers(players: readonly Player[], indexById: ReadonlyMap<string, number>): number[][] {
	const byRestCount = new Map<number, number[]>();
	for (const player of players) {
		if (!player.isActive) {
			continue;
		}
		const index = indexById.get(player.id);
		if (index === undefined) {
			continue;
		}
		const tier = byRestCount.get(player.restCount);
		if (tier === undefined) {
			byRestCount.set(player.restCount, [index]);
		} else {
			tier.push(index);
		}
	}

	return [...byRestCount.entries()].sort(([a], [b]) => b - a).map(([, indices]) => indices);
}

// 由上而下分配出場名額：整層放得下為 play，放不下但還有名額為 partial，名額用完為 rest。
// 沒有回合或名額為 0（人數不足以組成任何一場）時無從預估，一律 unknown。
function labelTiers(tiers: readonly number[][], round: Round | null, activeCount: number): NextUpTier[] {
	const capacity = round === null ? 0 : countPlaying(activeCount, round.format, round.courtCount);
	if (capacity === 0) {
		return tiers.map((indices) => ({ players: indices, outlook: "unknown" }));
	}

	let remaining = capacity;
	return tiers.map((indices) => {
		if (remaining >= indices.length) {
			remaining -= indices.length;
			return { players: indices, outlook: "play" };
		}
		if (remaining > 0) {
			remaining = 0;
			return { players: indices, outlook: "partial" };
		}
		return { players: indices, outlook: "rest" };
	});
}

function projectRound(round: Round, indexById: ReadonlyMap<string, number>): NonNullable<LiveBoard["round"]> {
	// 回合內的順序是依強度排的，照搬會讓看板的排列洩漏強度排名；序號依名單順序遞增排列。
	const toIndices = (ids: readonly string[]): number[] => ids.map((id) => indexById.get(id)!).sort((a, b) => a - b);

	return {
		roundNumber: round.roundNumber,
		matches: round.matches
			.slice()
			.sort((a, b) => a.courtNumber - b.courtNumber)
			.map((match) => {
				const teams: [number[], number[]] = [toIndices(match.teams[0].playerIds), toIndices(match.teams[1].playerIds)];
				// 計分中與待開始都不外露比分；已完成但缺比分屬資料損壞，同樣不輸出。
				if (match.status === "completed" && match.scores !== null) {
					return {
						courtNumber: match.courtNumber,
						status: "completed" as const,
						teams,
						score: { teamA: match.scores.teamA, teamB: match.scores.teamB },
						winner: match.winner,
					};
				}
				return { courtNumber: match.courtNumber, status: "pending" as const, teams, score: null, winner: null };
			}),
		resting: toIndices(round.restingPlayerIds),
	};
}

/** 把目前名單與回合投影成公開看板。 */
export function projectLiveBoard(input: ProjectLiveBoardInput): LiveBoard {
	const { players, round, expiresAt } = input;
	const { table, indexById } = buildPlayerTable(players, round);
	const tiers = buildTiers(players, indexById);
	const activeCount = tiers.reduce((sum, indices) => sum + indices.length, 0);

	return {
		expiresAt,
		players: table,
		round: round === null ? null : projectRound(round, indexById),
		nextUp: labelTiers(tiers, round, activeCount),
	};
}
