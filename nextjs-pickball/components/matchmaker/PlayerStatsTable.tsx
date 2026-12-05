// components/matchmaker/PlayerStatsTable.tsx
// 排行榜表格：純呈現元件，資料由 computePlayerStats 算好並排序完成傳入
// （lib/matchmaker/player-stats.ts），本檔不重新排序、不做任何
// id 回查，也不 import 任何 store——呈現決策（已不在名單的文字標示、null 的佔位符號）
// 集中在這裡，計算邏輯留在 lib/（spec「統計頁的路由與呈現」）。
"use client";

import { useTranslations } from "next-intl";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { pickTextColor } from "@/lib/matchmaker/colors";
import type { PlayerStat } from "@/lib/matchmaker/player-stats";

export interface PlayerStatsTableProps {
	stats: readonly PlayerStat[];
}

// 漸層角度沿用 lib/matchmaker/tile-style.ts 既有寫法，同一顏色來源在不同呈現位置
// 採一致角度；本元件不重用 playerTileStyle 本身——該函式簽名要求完整 Player
// （含 gender／rating 等排行榜色塊不需要的欄位），且它的 completed 參數在排行榜
// 情境下無意義，直接依 PlayerStat.colorFrom／colorTo 組字串更貼合本檔的資料形狀。
const GRADIENT_ANGLE_DEG = 135;

// 強度淨變化可正可負：正值補上「+」號讓正負一眼可辨，負值本身已帶負號、不重複處理，
// 0 則不補號（design 未規範此邊界，選擇不特殊化零值）。
function formatRatingDelta(delta: number): string {
	const sign = delta > 0 ? "+" : "";
	return `${sign}${delta.toFixed(2)}`;
}

export function PlayerStatsTable({ stats }: PlayerStatsTableProps) {
	const t = useTranslations("matchmakerStats");
	const tLabels = useTranslations("matchmakerLabels");
	// 最常搭檔／最常對手為 null（找不到）時顯示佔位文字，null 的顯示決策留在本檔。
	const noRecord = t("table.noRecord");
	return (
		// 標題列不構成 <table> 的可存取名稱，缺少名稱時螢幕閱讀器的表格清單只會讀到「表格」。
		<Table aria-label={t("table.accessibleName")}>
			<TableHeader>
				<TableRow>
					<TableHead>{t("table.rank")}</TableHead>
					<TableHead>{t("table.player")}</TableHead>
					<TableHead>{t("table.rating")}</TableHead>
					<TableHead>{t("table.played")}</TableHead>
					<TableHead>{t("table.record")}</TableHead>
					<TableHead>{t("table.winRate")}</TableHead>
					<TableHead>{t("table.ratingChange")}</TableHead>
					<TableHead>{t("table.topPartner")}</TableHead>
					<TableHead>{t("table.topOpponent")}</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{stats.map((stat, index) => {
					// 色塊一律用 stat.colorFrom／colorTo 渲染，不論 onRoster 為何——已離開名單者
					// 的中性灰已由 player-stats.ts 決定好，本檔不需要另外
					// 判斷「要不要換色」。
					const background = `linear-gradient(${GRADIENT_ANGLE_DEG}deg, ${stat.colorFrom}, ${stat.colorTo})`;
					const color = pickTextColor(stat.colorFrom, stat.colorTo);

					return (
						<TableRow key={stat.id} data-testid={`player-stat-row-${stat.id}`}>
							<TableCell>{index + 1}</TableCell>
							<TableCell>
								<span
									data-testid={`player-stat-badge-${stat.id}`}
									style={{ background, color }}
									className="inline-block rounded px-2 py-1"
								>
									{stat.name}
								</span>
								{!stat.onRoster && (
									<span className="ml-1 text-xs text-muted-foreground">
										{tLabels("notOnRoster")}
									</span>
								)}
							</TableCell>
							<TableCell>{stat.currentRating.toFixed(2)}</TableCell>
							<TableCell>{stat.gamesPlayed}</TableCell>
							<TableCell>
								{stat.wins} - {stat.losses} - {stat.draws}
							</TableCell>
							<TableCell>{Math.round(stat.winRate * 100)}%</TableCell>
							<TableCell>{formatRatingDelta(stat.ratingDelta)}</TableCell>
							<TableCell>{stat.mostFrequentPartner ?? noRecord}</TableCell>
							<TableCell>{stat.mostFrequentOpponent ?? noRecord}</TableCell>
						</TableRow>
					);
				})}
			</TableBody>
		</Table>
	);
}
