"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getPathname, Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { browserShareDeps, shareText, type ShareTextResult } from "@/lib/share/share-text";

interface DailyResultSummaryProps {
	challengeNumber: number;
	/** 每題對錯，依題序排列。 */
	answers: readonly boolean[];
	/** 完成後的連續天數，至少為 1。 */
	streak: number;
	bestStreak: number;
}

/** 每日挑戰的連續天數與分享區。會讀 `window`，只能在 `ssr: false` 之下渲染。 */
export function DailyResultSummary({ challengeNumber, answers, streak, bestStreak }: DailyResultSummaryProps) {
	const t = useTranslations("quiz.daily");
	const locale = useLocale();
	const [isSharing, setIsSharing] = useState(false);
	const [result, setResult] = useState<ShareTextResult | null>(null);

	const text = t("shareText", {
		challenge: challengeNumber,
		correct: answers.filter(Boolean).length,
		total: answers.length,
		streak,
		grid: answers.map((isCorrect) => (isCorrect ? "■" : "□")).join(""),
	});
	const url = `${window.location.origin}${getPathname({ href: "/quiz/daily", locale })}`;

	async function handleShare() {
		// 分享進行中再按一次會讓 navigator.share 丟 InvalidStateError
		if (isSharing) return;
		setIsSharing(true);
		// 先清空，再次複製時讀屏才會重新讀出結果
		setResult(null);
		setResult(await shareText({ text, url }, browserShareDeps()));
		setIsSharing(false);
	}

	let statusMessage = "";
	if (result === "copied") statusMessage = t("shareCopied");
	if (result === "failed") statusMessage = t("shareFailed");

	return (
		<div className="flex w-full max-w-xs flex-col gap-3">
			<p className="font-medium">{t("streakSummary", { current: streak, best: bestStreak })}</p>
			{/* 與實際送出的內容相同；點一下即全選，供無法自動複製時手動複製。 */}
			<p className="select-all whitespace-pre-line break-words rounded-lg border bg-muted px-4 py-3 text-left text-sm">
				{`${text}\n${url}`}
			</p>
			<Button
				size="lg"
				// 不用 disabled：分享選單開啟期間按鈕會失去焦點。重複點擊由 handleShare 擋下。
				aria-disabled={isSharing}
				className="w-full aria-disabled:cursor-default aria-disabled:bg-primary/50"
				onClick={() => void handleShare()}
			>
				{t("share")}
			</Button>
			<p role="status" className="min-h-5 text-sm text-muted-foreground">
				{statusMessage}
			</p>
			<Button variant="secondary" size="lg" className="w-full" asChild>
				<Link href="/quiz" transitionTypes={["nav-forward"]}>
					{t("practice")}
				</Link>
			</Button>
			{/* 不說「今天」已完成：跨過午夜才做完或分頁停留到隔天時，新題目已經開放。 */}
			<p className="text-sm text-muted-foreground">{t("comeBack", { challenge: challengeNumber })}</p>
		</div>
	);
}
