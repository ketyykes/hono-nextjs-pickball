// 把一輪對戰組成可以貼進聊天群組的純文字：一場一行，不以空格對齊，任何字型與寬度下都讀得懂。
// 內容與 ExportScene 分開組：匯出圖沒有休息名單，也不需要依寬度換行。

import type { MatchFormat } from "@pickball/core/matchmaker/allocation-types";
import type { Round, RoundMatch } from "@pickball/core/matchmaker/round-types";
import type { Player } from "@pickball/core/matchmaker/types";

/** 分享文字中的介面文字，由呼叫端依語系注入。 */
export interface RoundTextLabels {
	/** 首行：App 名稱、回合序號與對戰方式 */
	title(roundNumber: number, format: MatchFormat): string;
	/** 未完成的場次 */
	court(courtNumber: number, teamA: string, teamB: string): string;
	/** 已完成的場次，比分順序與隊伍順序相同 */
	courtWithScore(
		courtNumber: number,
		teamA: string,
		teamB: string,
		scores: { readonly teamA: number; readonly teamB: number },
	): string;
	resting(names: string): string;
	/** 末行，必須以網址結尾，聊天軟體才不會把後面的字當成網址的一部分 */
	link(url: string): string;
	/** 同隊兩人之間 */
	readonly partnerSeparator: string;
	/** 休息名單各人之間 */
	readonly nameSeparator: string;
	/** 場上球員已不在名單時的替代姓名 */
	readonly missingPlayerName: string;
}

// 姓名可能含換行（例如由 CSV 匯入），會破壞一場一行的格式
function toSingleLine(name: string): string {
	return name.replace(/\s+/g, " ");
}

function buildCourtLine(
	match: RoundMatch,
	nameById: ReadonlyMap<string, string>,
	labels: RoundTextLabels,
): string {
	const [teamA, teamB] = match.teams.map((team) =>
		team.playerIds.map((id) => nameById.get(id) ?? labels.missingPlayerName).join(labels.partnerSeparator),
	);
	if (match.status === "completed" && match.scores !== null) {
		return labels.courtWithScore(match.courtNumber, teamA, teamB, match.scores);
	}
	return labels.court(match.courtNumber, teamA, teamB);
}

/** 輸入視為唯讀；`url` 為對戰分配頁的正式網址。 */
export function buildRoundText(
	round: Round,
	players: readonly Player[],
	url: string,
	labels: RoundTextLabels,
): string {
	const nameById = new Map(players.map((player) => [player.id, toSingleLine(player.name)]));
	const lines = [
		labels.title(round.roundNumber, round.format),
		...round.matches.map((match) => buildCourtLine(match, nameById, labels)),
	];

	// 已離開名單的人不列入休息名單，與對戰頁的休息名單相同
	const restingNames = round.restingPlayerIds.flatMap((id) => nameById.get(id) ?? []);
	if (restingNames.length > 0) {
		lines.push(labels.resting(restingNames.join(labels.nameSeparator)));
	}

	return [...lines, "", labels.link(url)].join("\n");
}
