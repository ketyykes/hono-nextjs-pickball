// components/matchmaker/PlayerList.tsx
"use client";

import { useRef, useState } from "react";
import type { RefObject } from "react";
import { useTranslations } from "next-intl";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { PlayerCard } from "@/components/matchmaker/PlayerCard";
import { returnFocusOnClose } from "@/lib/dialogFocus";
import type { Player } from "@pickball/core/matchmaker/types";

interface PlayerListProps {
	players: Player[];
	onEdit: (player: Player, opener: HTMLElement) => void;
	onRemove: (id: string) => void;
	onToggleActive: (id: string) => void;
	/** 確認刪除後該列的按鈕已消失，焦點改移到這個元素。 */
	fallbackFocusRef?: RefObject<HTMLElement | null>;
}

// 列表容器：組合 PlayerCard，並在此層集中管理「刪除確認」的本地 UI 狀態
// （pendingDelete 記錄目前待確認刪除的對象，關閉後保留到下次開啟，淡出時內容才不會改變）。刪除 MUST 二次確認（prd.md 第 10 節），
// 故點擊卡片上的刪除鈕不會直接呼叫 onRemove，而是先開這裡的 AlertDialog。
// 編輯則不在此層開 Dialog——交由父層（app/matchmaker/players/page.tsx）統一管理
// 單一個編輯 Dialog，避免每筆卡片各自持有一份重複的編輯狀態與表單元件。
export function PlayerList({
	players,
	onEdit,
	onRemove,
	onToggleActive,
	fallbackFocusRef,
}: PlayerListProps) {
	const t = useTranslations("players.list");
	const tCard = useTranslations("players.card");
	const [pendingDelete, setPendingDelete] = useState<Player | null>(null);
	const [isDeleteOpen, setIsDeleteOpen] = useState(false);
	// 開啟刪除確認的按鈕，關閉後把焦點還給它；每次開啟都會覆寫，不需要清除
	const deleteOpenerRef = useRef<HTMLElement | null>(null);

	function requestDelete(player: Player, opener: HTMLElement) {
		deleteOpenerRef.current = opener;
		setPendingDelete(player);
		setIsDeleteOpen(true);
	}

	function pausePendingPlayer() {
		// 視窗開著時名單可能已在其他裝置改變，已經暫停的人再切換一次會變成恢復出場
		const current = players.find((player) => player.id === pendingDelete?.id);
		if (current?.isActive) onToggleActive(current.id);
	}

	return (
		<>
			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
				{players.map((player) => (
					<PlayerCard
						key={player.id}
						player={player}
						onEdit={(opener) => onEdit(player, opener)}
						onToggleActive={() => onToggleActive(player.id)}
						onDeleteRequest={(opener) => requestDelete(player, opener)}
					/>
				))}
			</div>

			<AlertDialog
				open={isDeleteOpen}
				onOpenChange={setIsDeleteOpen}
			>
				<AlertDialogContent
					onCloseAutoFocus={(event) =>
						returnFocusOnClose(event, deleteOpenerRef.current, fallbackFocusRef?.current ?? null)
					}
				>
					<AlertDialogHeader>
						<AlertDialogTitle>{t("deleteTitle")}</AlertDialogTitle>
						<AlertDialogDescription asChild>
							<div className="space-y-2">
								<p>{t("deleteConfirm", { name: pendingDelete?.name ?? "" })}</p>
								{pendingDelete?.isActive && <p>{t("deletePauseHint")}</p>}
								<p>{t("deleteMatchHint")}</p>
							</div>
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
						{pendingDelete?.isActive && (
							<AlertDialogAction variant="outline" onClick={pausePendingPlayer}>
								{tCard("sitOut")}
							</AlertDialogAction>
						)}
						<AlertDialogAction
							variant="destructive"
							onClick={() => {
								if (pendingDelete) onRemove(pendingDelete.id);
							}}
						>
							{t("confirmDelete")}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
