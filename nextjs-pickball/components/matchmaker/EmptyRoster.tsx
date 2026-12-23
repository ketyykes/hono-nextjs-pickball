// components/matchmaker/EmptyRoster.tsx
"use client";

import { UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

interface EmptyRosterProps {
	onAddPlayer: (opener: HTMLElement) => void;
}

// 空白初始狀態（spec Requirement「空白初始狀態」）：首次開啟 MUST 為空白，
// 系統 SHALL NOT 自動帶入任何假姓名、假分數或假資料，僅提供「新增第一位參賽者」
// 的操作入口。onAddPlayer 由父層注入、開啟與頁面頂部「新增參賽者」共用的同一個
// Dialog，避免重複實作兩份新增表單狀態；並傳出這顆按鈕，讓父層在對話框關閉後還原焦點。
export function EmptyRoster({ onAddPlayer }: EmptyRosterProps) {
	const t = useTranslations("players.empty");

	return (
		<div className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-border px-6 py-16 text-center">
			<UserPlus className="size-10 text-muted-foreground" aria-hidden="true" />
			<div className="space-y-1">
				<p className="text-lg font-semibold">{t("title")}</p>
				<p className="text-sm text-muted-foreground">{t("description")}</p>
			</div>
			<Button onClick={(event) => onAddPlayer(event.currentTarget)}>{t("addFirst")}</Button>
		</div>
	);
}
