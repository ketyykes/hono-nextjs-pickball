// app/[locale]/matchmaker/players/page.tsx
"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { EmptyRoster } from "@/components/matchmaker/EmptyRoster";
import { HomeScreenRosterNotice } from "@/components/matchmaker/HomeScreenRosterNotice";
import { IdleStorageNotice } from "@/components/matchmaker/IdleStorageNotice";
import { LocalImportNotice } from "@/components/matchmaker/LocalImportNotice";
import { PlayerForm } from "@/components/matchmaker/PlayerForm";
import type { PlayerFormSubmitValues } from "@/components/matchmaker/PlayerForm";
import { PlayerList } from "@/components/matchmaker/PlayerList";
import { RollCallDialog } from "@/components/matchmaker/RollCallDialog";
import { ResetRosterDialog } from "@/components/matchmaker/ResetRosterDialog";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { SyncStatusNotice } from "@/components/sync/SyncStatusNotice";
import { useRosterStore } from "@/hooks/useRosterStore";
import { returnFocusOnClose } from "@/lib/dialogFocus";
import { applyRollCallChanges, type RollCallChanges } from "@/lib/matchmaker/roll-call";
import { nextAutoGradient } from "@/lib/matchmaker/roster";
import { isContentBlocked } from "@/lib/sync/sync-status";
import type { Player } from "@pickball/core/matchmaker/types";

// 參賽者名單頁。全站 navbar 的 matchmaker 入口指向對戰頁 /matchmaker（主畫面），
// 不會同時掛第二條指到本頁的連結；本頁改由 matchmaker 區段內的區段導覽抵達。
//
// 新增／編輯共用同一個 PlayerForm，但各自開在獨立的 Dialog：新增 Dialog 由頁首按鈕
// 與 EmptyRoster 的入口共用同一份 open 狀態；編輯 Dialog 的開關則由「目前正在編輯
// 哪一位」（editingPlayer）決定，避免額外一顆 boolean 與 editingPlayer 脫鉤。
export default function PlayersPage() {
	const { players, droppedCount, addPlayer, updatePlayer, removePlayer, togglePlayerActive, resetRoster, syncStatus } =
		useRosterStore();
	const tPage = useTranslations("players.page");
	const tDialog = useTranslations("players.dialog");
	const [isAddOpen, setIsAddOpen] = useState(false);
	const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
	const titleRef = useRef<HTMLHeadingElement>(null);
	// 開啟對話框的按鈕，關閉後把焦點還給它；每次開啟都會覆寫，不需要清除
	const addOpenerRef = useRef<HTMLElement | null>(null);
	const editOpenerRef = useRef<HTMLElement | null>(null);

	// 新增表單的顏色選擇器預覽值，須與 addPlayer 實際套用的自動配色算法一致
	// （使用者未動過顏色選擇器時，PlayerForm 不會送出 colorFrom／colorTo，
	// 交由 nextAutoGradient 掃描目前名單已佔用的 palette index 後取用）。
	// 若改回 defaultGradient(players.length)，名單發生過刪除後兩者會算出不同顏色
	// ——使用者在表單看到的預覽色會與送出後實際拿到的顏色不一致（6.8）。
	const suggestedGradient = nextAutoGradient(players);

	function openAddDialog(opener: HTMLElement) {
		addOpenerRef.current = opener;
		setIsAddOpen(true);
	}

	function openEditDialog(player: Player, opener: HTMLElement) {
		editOpenerRef.current = opener;
		setEditingPlayer(player);
	}

	function handleAddSubmit(values: PlayerFormSubmitValues) {
		addPlayer(values);
		setIsAddOpen(false);
	}

	function handleEditSubmit(values: PlayerFormSubmitValues) {
		if (!editingPlayer) return;
		updatePlayer(editingPlayer.id, values);
		setEditingPlayer(null);
	}

	function handleRollCallApply(changes: RollCallChanges) {
		applyRollCallChanges(changes, { updatePlayer, addPlayer });
	}

	// 資料等待中、雲端名單載入中或失敗時沒有可信的名單；顯示空名單會誤導使用者重新建立，
	// 所以以提示取代主要內容。須排在所有 hook 之後，避免條件式呼叫 hook。
	if (isContentBlocked(syncStatus)) {
		return (
			<main
				data-sync-status={syncStatus}
				className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8"
			>
				<SyncStatusNotice status={syncStatus} />
			</main>
		);
	}

	return (
		<main
			// 本機模式為 undefined，React 不輸出屬性，訪客 DOM 不變
			data-sync-status={syncStatus === "local" ? undefined : syncStatus}
			className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8"
		>
			<SyncStatusNotice status={syncStatus} />
			{/* synced 只會出現在雲端模式；名單載入完成且為空時，提示可匯入訪客時期的本機資料 */}
			{syncStatus === "synced" && players.length === 0 && <LocalImportNotice />}
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					{/* 開啟對話框的按鈕已不在畫面上時（刪除該列、由空名單入口新增成功），焦點移到這裡 */}
					<h1 ref={titleRef} tabIndex={-1} className="text-2xl font-bold">
						{tPage("title")}
					</h1>
					<p className="text-sm text-muted-foreground">
						{tPage("count", { count: players.length })}
					</p>
				</div>
				<div className="flex flex-wrap gap-2">
					<Button onClick={(event) => openAddDialog(event.currentTarget)}>{tPage("add")}</Button>
					<RollCallDialog players={players} onApply={handleRollCallApply} />
					<ResetRosterDialog onConfirm={resetRoster} />
				</div>
			</div>

			{/* droppedCount > 0：讀取持久化資料時有損壞筆數被逐筆丟棄，SHALL NOT 靜默處理 */}
			{droppedCount > 0 && (
				<div
					role="alert"
					className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive"
				>
					{tPage("droppedNotice", { count: droppedCount })}
				</div>
			)}

			{syncStatus === "local" && (players.length > 0 ? <IdleStorageNotice /> : <HomeScreenRosterNotice />)}

			{players.length === 0 ? (
				<EmptyRoster onAddPlayer={openAddDialog} />
			) : (
				<PlayerList
					players={players}
					onEdit={openEditDialog}
					onRemove={removePlayer}
					onToggleActive={togglePlayerActive}
					fallbackFocusRef={titleRef}
				/>
			)}

			<Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
				<DialogContent
					onCloseAutoFocus={(event) =>
						returnFocusOnClose(event, addOpenerRef.current, titleRef.current)
					}
				>
					<DialogHeader>
						<DialogTitle>{tDialog("addTitle")}</DialogTitle>
						<DialogDescription>{tDialog("addDescription")}</DialogDescription>
					</DialogHeader>
					<PlayerForm
						mode="add"
						suggestedColorFrom={suggestedGradient.colorFrom}
						suggestedColorTo={suggestedGradient.colorTo}
						onSubmit={handleAddSubmit}
						onCancel={() => setIsAddOpen(false)}
					/>
				</DialogContent>
			</Dialog>

			<Dialog
				open={editingPlayer !== null}
				onOpenChange={(open) => {
					if (!open) setEditingPlayer(null);
				}}
			>
				<DialogContent
					onCloseAutoFocus={(event) =>
						returnFocusOnClose(event, editOpenerRef.current, titleRef.current)
					}
				>
					<DialogHeader>
						<DialogTitle>{tDialog("editTitle")}</DialogTitle>
						<DialogDescription>{tDialog("editDescription")}</DialogDescription>
					</DialogHeader>
					{editingPlayer && (
						<PlayerForm
							mode="edit"
							initialPlayer={editingPlayer}
							onSubmit={handleEditSubmit}
							onCancel={() => setEditingPlayer(null)}
						/>
					)}
				</DialogContent>
			</Dialog>
		</main>
	);
}
