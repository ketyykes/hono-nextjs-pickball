// components/matchmaker/EmptyStage.tsx
"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import type { Player } from "@pickball/core/matchmaker/types";
import { Link } from "@/i18n/navigation";
import { RollCallDialog } from "@/components/matchmaker/RollCallDialog";
import { Button } from "@/components/ui/button";
import type { RollCallChanges } from "@/lib/matchmaker/roll-call";

export interface EmptyStageProps {
	players: Player[];
	hasActivePlayers: boolean;
	onRollCallApply: (changes: RollCallChanges) => void;
	onGenerate: () => void;
}

// 空白球場狀態（spec Requirement「空白球場狀態」）：尚無目前回合時 MUST 顯示，
// SHALL NOT 顯示任何假名單、假比分或假場次——本元件不 import PlayerTile／
// ScoreEntry／CourtCard，結構上就不可能帶出假資料。
//
// 入口依名單狀態分流：有可出場參賽者時給「建立第一輪」（onGenerate 由父層注入，等同呼叫
// 「產生本輪對戰」）；名單為空或全員暫停出場時，主要動作是貼上接龍，不換頁就能有可出場的人，
// 另保留導向 /matchmaker/players 的「加入參賽者」。SHALL NOT 只給一顆按不動的「建立第一輪」。
export function EmptyStage({ players, hasActivePlayers, onRollCallApply, onGenerate }: EmptyStageProps) {
	const t = useTranslations("matchStage.emptyStage");
	const createButtonRef = useRef<HTMLButtonElement>(null);
	const focusCreateRef = useRef(false);

	// 確認點名後，對話框與它的觸發按鈕一起移除，Radix 沒有元素可以還原焦點，
	// 所以由這裡移到下一步。沒有確認過點名的名單變動不處理；點名因雲端重新載入而沒套用時
	// 旗標會留到名單載入後，那時使用者可能已移到別的控制項，所以焦點還在別處就不搶。
	useEffect(() => {
		if (!hasActivePlayers || !focusCreateRef.current) return;
		focusCreateRef.current = false;
		const focused = document.activeElement;
		if (focused !== null && focused !== document.body) return;
		createButtonRef.current?.focus();
	}, [hasActivePlayers]);

	function handleRollCallApply(changes: RollCallChanges) {
		focusCreateRef.current = true;
		onRollCallApply(changes);
	}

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
			<div className="flex flex-wrap justify-center gap-2 max-md:[&>*]:min-h-11">
				{hasActivePlayers ? (
					<Button ref={createButtonRef} type="button" onClick={onGenerate}>
						{t("createFirstRound")}
					</Button>
				) : (
					<>
						<RollCallDialog players={players} onApply={handleRollCallApply} triggerVariant="default" />
						<Button asChild variant="outline">
							<Link href="/matchmaker/players">{t("addPlayers")}</Link>
						</Button>
					</>
				)}
			</div>
			{!hasActivePlayers && (
				<Link
					href="/rotation"
					transitionTypes={["nav-forward"]}
					className="inline-flex min-h-11 items-center text-sm underline underline-offset-4"
				>
					{t("rotationLink")}
				</Link>
			)}
		</div>
	);
}
