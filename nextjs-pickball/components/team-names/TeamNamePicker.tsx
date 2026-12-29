"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { RandomSource } from "@/lib/quiz/shuffle";
import { browserShareDeps, shareText } from "@/lib/share/share-text";

interface TeamNamePickerLabels {
	region: string;
	empty: string;
	draw: string;
	again: string;
	copy: string;
	copied: string;
	copyFailed: string;
}

interface TeamNamePickerProps {
	/** 不重複的隊名 */
	names: readonly string[];
	/** 文案由 server 元件傳入，不必把整個 namespace 送到瀏覽器 */
	labels: TeamNamePickerLabels;
	/** 亂數來源；測試傳入固定值。 */
	random?: RandomSource;
}

export function TeamNamePicker({ names, labels, random = Math.random }: TeamNamePickerProps) {
	const [drawn, setDrawn] = useState<string | null>(null);
	const [copyMessage, setCopyMessage] = useState("");

	function handleDraw() {
		// 排除目前這一個，連續抽才不會看起來沒反應
		const candidates = names.filter((name) => name !== drawn);
		setDrawn(candidates[Math.floor(random() * candidates.length)]);
		setCopyMessage("");
	}

	async function handleCopy(name: string) {
		// 先清空，再次複製時讀屏才會重新讀出結果
		setCopyMessage("");
		const { writeText } = browserShareDeps();
		const result = await shareText({ text: name }, { writeText });
		setCopyMessage(result === "copied" ? labels.copied : labels.copyFailed);
	}

	return (
		<section aria-label={labels.region} className="mt-6 rounded-lg border p-6 text-center">
			<p
				role="status"
				data-testid="drawn-name"
				className={drawn === null ? "text-3xl font-bold text-muted-foreground" : "text-3xl font-bold"}
			>
				{drawn ?? labels.empty}
			</p>
			<div className="mt-5 flex flex-wrap justify-center gap-3">
				<Button type="button" className="h-11 px-5" onClick={handleDraw}>
					{drawn === null ? labels.draw : labels.again}
				</Button>
				{drawn !== null && (
					<Button type="button" variant="outline" className="h-11 px-5" onClick={() => void handleCopy(drawn)}>
						{labels.copy}
					</Button>
				)}
			</div>
			{/* 預留一行，訊息出現時下方不會移動 */}
			<p role="status" className="mt-3 min-h-5 text-sm text-muted-foreground">
				{copyMessage}
			</p>
		</section>
	);
}
