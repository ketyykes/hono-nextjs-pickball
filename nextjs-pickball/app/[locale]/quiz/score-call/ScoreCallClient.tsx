"use client";

import dynamic from "next/dynamic";

// 練習會用亂數與 localStorage，以 ssr: false 載入避免 hydration 不一致；
// ssr: false 只允許在 Client Component 中使用，所以另立 wrapper。
const ScoreCallDrill = dynamic(
	() => import("@/components/quiz/ScoreCallDrill").then((m) => m.ScoreCallDrill),
	{
		ssr: false,
		loading: () => <div className="h-64 animate-pulse rounded-lg bg-muted" />,
	},
);

export function ScoreCallClient() {
	return <ScoreCallDrill />;
}
