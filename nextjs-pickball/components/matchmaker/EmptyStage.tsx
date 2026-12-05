// components/matchmaker/EmptyStage.tsx
"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export interface EmptyStageProps {
	hasActivePlayers: boolean;
	onGenerate: () => void;
}

// 空白球場狀態（spec Requirement「空白球場狀態」）：尚無目前回合時 MUST 顯示，
// SHALL NOT 顯示任何假名單、假比分或假場次——本元件不 import PlayerTile／
// ScoreEntry／CourtCard，結構上就不可能帶出假資料。
//
// 入口依名單狀態分流：有可出場參賽者時
// 給「建立第一輪」（onGenerate 由父層注入，等同呼叫「產生本輪對戰」）；名單為空
// （或全員暫停出場）時改給導向 /matchmaker/players 的「加入參賽者」——
// SHALL NOT 只給一顆按不動的「建立第一輪」，那會讓使用者停在死路上。
export function EmptyStage({ hasActivePlayers, onGenerate }: EmptyStageProps) {
	const t = useTranslations("matchStage.emptyStage");

	return (
		<div
			data-testid="empty-stage"
			className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-border px-6 py-16 text-center"
		>
			<div className="space-y-1">
				<p className="text-lg font-semibold">{hasActivePlayers ? t("readyTitle") : t("noPlayersTitle")}</p>
				<p className="text-sm text-muted-foreground">
					{hasActivePlayers ? t("readyDescription") : t("noPlayersDescription")}
				</p>
			</div>
			{hasActivePlayers ? (
				<Button type="button" onClick={onGenerate}>
					{t("createFirstRound")}
				</Button>
			) : (
				<Button asChild>
					<Link href="/matchmaker/players">{t("addPlayers")}</Link>
				</Button>
			)}
		</div>
	);
}
