"use client";

import dynamic from "next/dynamic";

// 卡片由亂數與 localStorage 決定，以 ssr: false 載入避免 hydration 不一致；
// ssr: false 只允許在 Client Component 中使用，所以另立 wrapper。
const BingoCard = dynamic(() => import("@/components/bingo/BingoCard").then((m) => m.BingoCard), {
	ssr: false,
	// 下方預留狀態文字與按鈕的高度，載入後說明不會往下跳
	loading: () => <div className="mb-26 aspect-square animate-pulse rounded-lg bg-muted" />,
});

export function BingoClient() {
	return <BingoCard />;
}
