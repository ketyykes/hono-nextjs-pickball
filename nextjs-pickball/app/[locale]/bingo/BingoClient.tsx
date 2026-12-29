"use client";

import dynamic from "next/dynamic";

// 卡片由亂數與 localStorage 決定，以 ssr: false 載入避免 hydration 不一致；
// ssr: false 只允許在 Client Component 中使用，所以另立 wrapper。
const BingoCard = dynamic(() => import("@/components/bingo/BingoCard").then((m) => m.BingoCard), {
	ssr: false,
	loading: () => <div className="aspect-square animate-pulse rounded-lg bg-muted" />,
});

export function BingoClient() {
	return <BingoCard />;
}
