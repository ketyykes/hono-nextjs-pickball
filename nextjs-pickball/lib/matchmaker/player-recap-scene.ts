// 個人戰績圖片的內容。版面與今日戰報共用 recap-scene.ts 的 layoutRecap。

import type { PlayerRecap } from "./player-recap";
import { layoutRecap } from "./recap-scene";
import type { MeasureText, RecapFrameText, RecapItem, RecapScene, RecapText } from "./recap-scene";

/** 圖上的文字，由元件層依語系提供 */
export interface PlayerRecapText
	extends RecapFrameText,
		Pick<RecapText, "title" | "matchesLabel" | "pointsLabel" | "longestWinStreak" | "wins" | "matches" | "tiedPlayers"> {
	readonly winsLabel: string;
	readonly topPartner: string;
	/** 只贏一場時不寫「最驚險」 */
	closestWin(winCount: number): string;
	/** 同一天只寫一個日期 */
	dateRange(firstPlayedAt: string, latestPlayedAt: string): string;
}

export interface PlayerRecapSceneOptions {
	readonly text: PlayerRecapText;
	readonly hideNames: boolean;
	readonly measure: MeasureText;
}

export function buildPlayerRecapScene(
	recap: PlayerRecap,
	{ text, hideNames, measure }: PlayerRecapSceneOptions,
): RecapScene {
	const { closestWin, longestWinStreak, topPartners } = recap;
	const items: RecapItem[] = [];
	if (closestWin) items.push({ kind: "match", label: text.closestWin(recap.winCount), match: closestWin });
	if (longestWinStreak !== null) {
		items.push({ kind: "text", label: text.longestWinStreak, value: text.wins(longestWinStreak) });
	}
	if (topPartners) {
		items.push({
			kind: "leaders",
			label: text.topPartner,
			leaders: topPartners,
			detail: text.matches(topPartners.count),
			tied: text.tiedPlayers,
		});
	}

	const dateRange = text.dateRange(recap.firstPlayedAt, recap.latestPlayedAt);
	return layoutRecap(
		{
			title: hideNames ? text.title : recap.player.name,
			subtitle: hideNames ? dateRange : `${text.title} · ${dateRange}`,
			totals: [
				{ value: recap.matchCount, label: text.matchesLabel },
				{ value: recap.winCount, label: text.winsLabel },
				{ value: recap.pointCount, label: text.pointsLabel },
			],
			items,
		},
		{ text, hideNames, measure },
	);
}
