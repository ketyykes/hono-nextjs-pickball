"use client";

import dynamic from "next/dynamic";

// 會讀 localStorage，以 ssr: false 載入避免 hydration 不一致；
// ssr: false 只允許在 Client Component 中使用，所以另立 wrapper。
const TeamDraw = dynamic(() => import("@/components/tournament/TeamDraw").then((m) => m.TeamDraw), {
	ssr: false,
	loading: () => <div className="h-80 animate-pulse rounded-lg bg-muted" />,
});

export function TeamDrawClient() {
	return <TeamDraw />;
}
