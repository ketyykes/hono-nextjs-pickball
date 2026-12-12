// components/matchmaker/NewSessionDialog.tsx
"use client";

import { useId } from "react";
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
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

interface NewSessionDialogProps {
	// 沒有回合、休息次數也全為 0 時沒有東西可清，按鈕停用而非隱藏，
	// 讓使用者知道入口在哪裡，也知道現在為什麼按不了
	disabled: boolean;
	onConfirm: () => void;
}

// 開新球聚前的二次確認：會清除目前回合與計時並把休息次數歸零，且無法復原。
// 停用說明用 aria-describedby 接到按鈕，讀螢幕閱讀器的人才聽得到停用原因。
export function NewSessionDialog({ disabled, onConfirm }: NewSessionDialogProps) {
	const t = useTranslations("matchStage.newSession");
	const hintId = useId();

	return (
		<div className="flex flex-col items-start gap-2">
			<AlertDialog>
				<AlertDialogTrigger asChild>
					<Button variant="outline" disabled={disabled} aria-describedby={disabled ? hintId : undefined}>
						{t("trigger")}
					</Button>
				</AlertDialogTrigger>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>{t("title")}</AlertDialogTitle>
						<AlertDialogDescription>{t("description")}</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
						<AlertDialogAction variant="destructive" onClick={onConfirm}>
							{t("confirm")}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
			{disabled && (
				<p id={hintId} className="text-sm text-muted-foreground">
					{t("disabledHint")}
				</p>
			)}
		</div>
	);
}
