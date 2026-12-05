// components/matchmaker/HistoryRecordCard.tsx
"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useLocale, useTranslations } from "next-intl";
import type { HistoryTeam, MatchHistoryEntry } from "@pickball/core/matchmaker/history";

export interface HistoryRecordCardProps {
	entry: MatchHistoryEntry;
}

// 長清單每張卡都要格式化，Intl.DateTimeFormat 的建立成本不低，故依語系快取、不在每次 render 重建。
const playedAtFormatters = new Map<string, Intl.DateTimeFormat>();

function getPlayedAtFormatter(locale: string): Intl.DateTimeFormat {
	const cached = playedAtFormatters.get(locale);
	if (cached) {
		return cached;
	}
	const formatter = new Intl.DateTimeFormat(locale, {
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		hourCycle: "h23",
	});
	playedAtFormatters.set(locale, formatter);
	return formatter;
}

// 對戰時間以裝置時區、帶語系格式化，供人眼閱讀；<time dateTime> 另外保留原始 ISO 字串
// 供機器可讀與測試斷言。刻意不設 timeZone、不用 useFormatter：卡片時間要與 CSV 的裝置時區一致，
// 且本元件只在 hydration 後才渲染，伺服器輸出不會帶建置機時區的字串。
// hourCycle 固定 h23，zh-TW 才會輸出與舊版手寫格式相同的 YYYY/MM/DD HH:mm。
function formatPlayedAt(playedAt: string, locale: string): string {
	return (
		getPlayedAtFormatter(locale)
			.format(new Date(playedAt))
			// 較新的 ICU 會在 zh-TW 的日期與時間之間放細空白（U+2009），與舊版手寫格式的半形空白不同；
			// 各瀏覽器的 ICU 版本也不同，統一換回半形空白以維持 YYYY/MM/DD HH:mm 逐字不變
			.replace(/[\u2009\u202f\u00a0]/g, " ")
	);
}

// 單一隊伍區塊：球員姓名一律取自紀錄內的姓名快照（team.players[].name），SHALL NOT
// 以 id 回查目前名單——參賽者可能已被刪除或改名，回查會讓過去的賽果變成空白
// （spec「歷史紀錄的顯示欄位」）。賽前／賽後分數逐位球員呈現，兩者同時顯示。
function TeamBlock({
	team,
	label,
	isWinner,
	isDraw,
	testId,
}: {
	team: HistoryTeam;
	label: string;
	isWinner: boolean;
	isDraw: boolean;
	testId: string;
}) {
	const tHistory = useTranslations("matchmakerHistory");
	const tLabels = useTranslations("matchmakerLabels");
	return (
		<div data-testid={testId} className="flex flex-col gap-1">
			<div className="flex items-center gap-1 text-xs text-muted-foreground">
				<span>{label}</span>
				{isWinner && (
					<Badge variant="outline" className="border-current bg-transparent text-current">
						{tHistory("card.win")}
					</Badge>
				)}
				{/* 平局（僅計時回合可能出現）不得為任一隊顯示「勝」，改顯示平手標籤——
				    色彩不得為唯一資訊來源（prd.md 12.5），視覺權重比照上方「勝」Badge
				    共用同一套樣式 class。 */}
				{isDraw && (
					<Badge variant="outline" className="border-current bg-transparent text-current">
						{tLabels("draw")}
					</Badge>
				)}
			</div>
			{team.players.map((player) => (
				<div key={player.id} className="text-sm">
					<span className="font-medium">{player.name}</span>{" "}
					<span className="text-xs text-muted-foreground">
						{player.ratingBefore.toFixed(2)} → {player.ratingAfter.toFixed(2)}
					</span>
				</div>
			))}
		</div>
	);
}

// 單筆歷史紀錄卡片：呈現 prd.md 8.2 全部欄位（spec「歷史紀錄的顯示欄位」）。
// 分數（賽前／賽後、比分）與勝方一律照寫入值原樣顯示，本元件不重新計算。
export function HistoryRecordCard({ entry }: HistoryRecordCardProps) {
	const locale = useLocale();
	const tHistory = useTranslations("matchmakerHistory");
	const tLabels = useTranslations("matchmakerLabels");
	return (
		<Card data-testid={`history-record-${entry.matchId}`} className="gap-3 py-4">
			<CardContent className="flex flex-col gap-3 px-4">
				<div className="flex flex-wrap items-center justify-between gap-2 text-sm">
					<div className="flex flex-wrap items-center gap-2">
						<span className="font-semibold">{tLabels("court", { number: entry.courtNumber })}</span>
						<Badge variant="secondary">{tLabels(`format.${entry.format}`)}</Badge>
						{/* 雙打組成標示只在雙打時渲染，單打 SHALL NOT 顯示（spec「歷史紀錄的顯示欄位」）。
						    以 entry.format === "doubles" 直接判斷而非額外 isDoubles 變數，讓 discriminated
						    union 在此分支內把 entry 收窄為雙打分支，doublesComposition 才存在。 */}
						{entry.format === "doubles" && (
							<Badge variant="secondary">{tLabels(`doublesComposition.${entry.doublesComposition}`)}</Badge>
						)}
					</div>
					<time dateTime={entry.playedAt} className="text-xs text-muted-foreground">
						{formatPlayedAt(entry.playedAt, locale)}
					</time>
				</div>

				<div className="grid grid-cols-2 gap-3">
					<TeamBlock
						team={entry.teamA}
						label={tLabels("team.teamA")}
						isWinner={entry.winner === "teamA"}
						isDraw={entry.winner === "draw"}
						testId={`history-record-${entry.matchId}-team-a`}
					/>
					<TeamBlock
						team={entry.teamB}
						label={tLabels("team.teamB")}
						isWinner={entry.winner === "teamB"}
						isDraw={entry.winner === "draw"}
						testId={`history-record-${entry.matchId}-team-b`}
					/>
				</div>

				<Separator />
				<div className="flex items-center justify-between gap-2 text-sm">
					<div
						data-testid={`history-record-${entry.matchId}-score`}
						className="flex shrink-0 items-center gap-1 font-semibold"
					>
						<span>{entry.scoreA}</span>
						<span>:</span>
						<span>{entry.scoreB}</span>
					</div>
					<span className="min-w-0 break-all text-right text-xs text-muted-foreground">{tHistory("card.matchId", { id: entry.matchId })}</span>
				</div>
			</CardContent>
		</Card>
	);
}
