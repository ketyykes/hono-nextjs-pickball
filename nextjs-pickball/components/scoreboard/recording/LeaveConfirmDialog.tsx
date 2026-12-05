"use client";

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

interface LeaveConfirmDialogProps {
	open: boolean;
	/** 錄影仍在進行（離開後會被停止）；false 代表已停止但影片尚未存檔 */
	recording: boolean;
	onStay: () => void;
	onLeave: () => void;
}

// 錄影中或影片未存檔時，點站內連結先經過這個確認框
export function LeaveConfirmDialog({ open, recording, onStay, onLeave }: LeaveConfirmDialogProps) {
	const t = useTranslations("recording.leave");

	return (
		<AlertDialog
			open={open}
			onOpenChange={(next) => {
				if (!next) onStay();
			}}
		>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>{t("title")}</AlertDialogTitle>
					<AlertDialogDescription>
						{recording ? t("descriptionRecording") : t("descriptionStopped")}
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>{t("stay")}</AlertDialogCancel>
					<AlertDialogAction onClick={onLeave}>{t("leave")}</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
