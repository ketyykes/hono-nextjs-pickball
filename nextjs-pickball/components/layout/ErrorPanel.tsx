"use client";

import { Button } from "@/components/ui/button";

interface ErrorPanelProps {
	title: string;
	description: string;
	retryLabel: string;
	backHomeLabel: string;
	/** 已含語系前綴的首頁網址 */
	homeHref: string;
	/** 一頁只能有一個 h1；全站錯誤頁的第二個語系用 h2 */
	heading?: "h1" | "h2";
	onRetry: () => void;
}

// 首頁連結刻意用原生 <a> 整頁載入：錯誤畫面只在路徑改變時清除，首頁自己出錯時，
// 站內換頁回到同一個路徑不會恢復；整頁載入也會重建壞掉的前端狀態。
export function ErrorPanel({
	title,
	description,
	retryLabel,
	backHomeLabel,
	homeHref,
	heading: Heading = "h1",
	onRetry,
}: ErrorPanelProps) {
	return (
		<>
			<Heading className="font-outfit text-3xl font-bold tracking-tight">{title}</Heading>
			<p className="mt-2 text-muted-foreground">{description}</p>
			<div className="mt-8 flex flex-wrap gap-3">
				<Button type="button" onClick={onRetry}>
					{retryLabel}
				</Button>
				<Button asChild variant="outline">
					<a href={homeHref}>{backHomeLabel}</a>
				</Button>
			</div>
		</>
	);
}
