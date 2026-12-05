"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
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
import { Undo2, RotateCcw, Video } from "lucide-react";
import { cn } from "@/lib/utils";

interface ActionBarProps {
	canUndo: boolean;
	onUndo: () => void;
	onReset: () => void;
	focusMode?: boolean;
	// 錄影入口：兩種模式都渲染；不支援錄影時照常可按，由懸浮框說明原因
	onOpenRecording?: () => void;
	recordingOpen?: boolean;
}

export function ActionBar({
	canUndo,
	onUndo,
	onReset,
	focusMode = false,
	onOpenRecording,
	recordingOpen = false,
}: ActionBarProps) {
	const t = useTranslations("scoreboard");
	const tRecording = useTranslations("recording");
	const [confirmOpen, setConfirmOpen] = useState(false);
	return (
		// 專注模式時收為浮動縮小版，把整列的固定高度讓給分數面板。
		// z-40 需低於 portal 到 body 的 AlertDialog/GameOverDialog（z-50），
		// 否則浮動列會蓋在確認框之上。
		<div
			className={cn(
				"flex items-center justify-center",
				focusMode
					? "fixed bottom-2 left-1/2 z-40 -translate-x-1/2 gap-2 rounded-full border border-border bg-background/80 px-3 py-1.5 shadow-lg backdrop-blur"
					: "gap-4 border-t border-border px-4 py-3",
			)}
		>
			<Button variant="outline" disabled={!canUndo} onClick={onUndo} aria-label={t("actions.undoLabel")}>
				<Undo2 className="mr-2 size-4" />
				{t("actions.undo")}
			</Button>
			<Button variant="outline" onClick={() => setConfirmOpen(true)} aria-label={t("actions.resetLabel")}>
				<RotateCcw className="mr-2 size-4" />
				{t("actions.reset")}
			</Button>
			{onOpenRecording && (
				<Button
					variant="outline"
					onClick={onOpenRecording}
					aria-label={tRecording("entry.label")}
					aria-expanded={recordingOpen}
				>
					<Video className="mr-2 size-4" />
					{tRecording("entry.text")}
				</Button>
			)}
			<AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>{t("resetDialog.title")}</AlertDialogTitle>
						<AlertDialogDescription>
							{t("resetDialog.description")}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>{t("resetDialog.cancel")}</AlertDialogCancel>
						<AlertDialogAction
							onClick={() => {
								onReset();
							}}
						>
							{t("resetDialog.confirm")}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}
