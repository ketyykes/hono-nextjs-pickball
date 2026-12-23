// components/matchmaker/PlayerCard.tsx
"use client";

import { Pause } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { pickTextColor } from "@/lib/matchmaker/colors";
import type { Player } from "@pickball/core/matchmaker/types";

interface PlayerCardProps {
	player: Player;
	/** opener 為被按下的按鈕，供對話框關閉後還原焦點（onDeleteRequest 同）。 */
	onEdit: (opener: HTMLElement) => void;
	onToggleActive: () => void;
	onDeleteRequest: (opener: HTMLElement) => void;
}

// 卡片底色由使用者自選，單一顏色的焦點框總有配色看不清楚；
// 光環內側留 2px 白色間隔，不論底色為何都有清楚的邊界。
const CARD_BUTTON_FOCUS = "focus-visible:ring-offset-2 focus-visible:ring-offset-background";

// 單筆參賽者卡片：背景為使用者自訂的雙色漸層（colorFrom → colorTo），屬動態值
// 必須用 inline style——Tailwind class 只能表達預先定義好的固定色階，無法涵蓋
// 使用者任意選取的 hex 組合。前景色由 pickTextColor 依 WCAG 對比度公式計算，
// 確保漸層背景上的文字維持可讀。
//
// 暫停出場者除了會顯示的文字徽章外不改變卡片底色本身：spec／prd.md 12.5 要求
// 色彩不得作為唯一資訊來源，因此用「文字＋圖示」的 Badge 標示狀態，而不是單純
// 把卡片變灰——那樣色弱使用者或黑白螢幕仍看不出差異。
export function PlayerCard({ player, onEdit, onToggleActive, onDeleteRequest }: PlayerCardProps) {
	const t = useTranslations("players.card");
	const tLabels = useTranslations("matchmakerLabels");
	const foreground = pickTextColor(player.colorFrom, player.colorTo);

	return (
		<Card
			className="gap-3 overflow-hidden border-0 py-0"
			style={{
				background: `linear-gradient(135deg, ${player.colorFrom}, ${player.colorTo})`,
				color: foreground,
			}}
		>
			<CardContent className="flex flex-col gap-3 p-4">
				<div className="flex items-start justify-between gap-2">
					<div className="min-w-0">
						<p className="truncate text-lg font-semibold">{player.name}</p>
						{/* 次要文字改用較小字級與一般字重做視覺層級區分，不用 opacity——
						    pickTextColor 是針對文字完全不透明算出的前景色，疊加透明度會讓
						    實際對比低於計算值（6.10：amber／lime 兩組 margin 僅約 25%，
						    打折後理論上可能跌破可讀門檻）。 */}
						<p className="text-xs font-normal">
							{tLabels("playerSummary", {
								gender: player.gender,
								rating: player.rating.toFixed(2),
							})}
						</p>
					</div>
					{/* 非顏色的狀態標示：文字「暫停出場」+ Pause 圖示，不倚賴顏色辨識 */}
					{!player.isActive && (
						<Badge
							variant="outline"
							className="shrink-0 gap-1 border-current bg-transparent text-current"
						>
							<Pause className="size-3" aria-hidden="true" />
							{t("sittingOut")}
						</Badge>
					)}
				</div>
				<div className="flex flex-wrap gap-2">
					<Button
						variant="secondary"
						size="sm"
						className={CARD_BUTTON_FOCUS}
						onClick={onToggleActive}
					>
						{player.isActive ? t("sitOut") : t("bringBack")}
					</Button>
					<Button
						variant="secondary"
						size="sm"
						className={CARD_BUTTON_FOCUS}
						onClick={(event) => onEdit(event.currentTarget)}
					>
						{t("edit")}
					</Button>
					<Button
						variant="destructive"
						size="sm"
						className={CARD_BUTTON_FOCUS}
						onClick={(event) => onDeleteRequest(event.currentTarget)}
					>
						{t("delete")}
					</Button>
				</div>
			</CardContent>
		</Card>
	);
}
