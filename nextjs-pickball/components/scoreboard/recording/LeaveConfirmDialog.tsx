"use client";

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

const KEEP_NOTICE = "影片會暫時保留，回到計分板就能存檔；重新整理或關閉分頁則會遺失。";

// 錄影中或影片未存檔時，點站內連結先經過這個確認框
export function LeaveConfirmDialog({ open, recording, onStay, onLeave }: LeaveConfirmDialogProps) {
	return (
		<AlertDialog
			open={open}
			onOpenChange={(next) => {
				if (!next) onStay();
			}}
		>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>錄影尚未存檔</AlertDialogTitle>
					<AlertDialogDescription>
						{recording ? `離開後錄影會停止。${KEEP_NOTICE}` : KEEP_NOTICE}
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>留在此頁</AlertDialogCancel>
					<AlertDialogAction onClick={onLeave}>仍要離開</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
