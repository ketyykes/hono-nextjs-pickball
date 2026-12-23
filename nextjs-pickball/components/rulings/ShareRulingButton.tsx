"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { browserShareDeps, shareText, type ShareTextResult } from "@/lib/share/share-text";

interface ShareRulingButtonProps {
	text: string;
	url: string;
	label: string;
	/** 給讀屏的名稱，含該條的問題，才分得出是哪一條 */
	accessibleLabel: string;
	copiedMessage: string;
	failedMessage: string;
}

/** 文案由 server 元件傳入，這一頁就不必把整份翻譯送到瀏覽器。 */
export function ShareRulingButton({
	text,
	url,
	label,
	accessibleLabel,
	copiedMessage,
	failedMessage,
}: ShareRulingButtonProps) {
	const [isSharing, setIsSharing] = useState(false);
	const [result, setResult] = useState<ShareTextResult | null>(null);

	async function handleShare() {
		// 分享進行中再按一次會讓 navigator.share 丟 InvalidStateError
		if (isSharing) return;
		setIsSharing(true);
		// 先清空，再次複製時讀屏才會重新讀出結果
		setResult(null);
		setResult(await shareText({ text, url }, browserShareDeps()));
		setIsSharing(false);
	}

	let message = "";
	if (result === "copied") message = copiedMessage;
	if (result === "failed") message = failedMessage;

	return (
		<div className="flex flex-wrap items-center justify-end gap-x-3">
			<p role="status" className="text-sm text-muted-foreground">
				{message}
			</p>
			<Button
				variant="outline"
				aria-label={accessibleLabel}
				// 不用 disabled：分享選單開啟期間按鈕會失去焦點。重複點擊由 handleShare 擋下。
				aria-disabled={isSharing}
				className="h-11 aria-disabled:cursor-default aria-disabled:text-muted-foreground"
				onClick={() => void handleShare()}
			>
				{label}
			</Button>
		</div>
	);
}
