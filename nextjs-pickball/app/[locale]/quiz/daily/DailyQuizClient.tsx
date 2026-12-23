"use client";

import dynamic from "next/dynamic";
import type { Question } from "@/data/quiz/questions";

// 每日挑戰會讀日期與 localStorage，以 ssr: false 載入避免 hydration 不一致；
// ssr: false 只允許在 Client Component 中使用，所以另立 wrapper。
const DailyChallenge = dynamic(
	() => import("@/components/quiz/DailyChallenge").then((m) => m.DailyChallenge),
	{
		ssr: false,
		loading: () => (
			<div className="animate-pulse h-64 rounded-lg bg-muted" />
		),
	},
);

interface DailyQuizClientProps {
	questionBank: readonly Question[];
}

export function DailyQuizClient({ questionBank }: DailyQuizClientProps) {
	return <DailyChallenge questionBank={questionBank} />;
}
