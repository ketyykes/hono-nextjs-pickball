"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { getPathname, Link } from "@/i18n/navigation";
import type { DrillTopic } from "@/lib/quiz/score-call/question";
import { weakestTopic } from "@/lib/quiz/score-call/session";
import { browserShareDeps, shareText, type ShareTextResult } from "@/lib/share/share-text";

const TOPICS = {
	singles: { labelKey: "topicSingles", anchor: "scoring" },
	point: { labelKey: "topicPoint", anchor: "scoring" },
	secondServer: { labelKey: "topicSecondServer", anchor: "serve" },
	sideOut: { labelKey: "topicSideOut", anchor: "serve" },
	side: { labelKey: "topicSide", anchor: "serve" },
} as const satisfies Record<DrillTopic, { labelKey: string; anchor: "scoring" | "serve" }>;

const REVIEW_LINK_KEYS = { scoring: "reviewScoring", serve: "reviewServe" } as const;

interface ScoreCallResultProps {
	correctCount: number;
	missedTopics: readonly DrillTopic[];
	/** 這一輪開始前的最佳紀錄；沒有紀錄為 0。 */
	previousBest: number;
	onRetry: () => void;
}

/** 報分練習一輪結束的成績。會讀 `window`，只能在 `ssr: false` 之下渲染。 */
export function ScoreCallResult({ correctCount, missedTopics, previousBest, onRetry }: ScoreCallResultProps) {
	const t = useTranslations("quiz.scoreCall");
	const tQuiz = useTranslations("quiz");
	const locale = useLocale();
	const headingRef = useRef<HTMLHeadingElement>(null);
	const [isSharing, setIsSharing] = useState(false);
	const [shareResult, setShareResult] = useState<ShareTextResult | null>(null);

	useEffect(() => {
		headingRef.current?.focus({ preventScroll: true });
		headingRef.current?.scrollIntoView({ block: "nearest" });
	}, []);

	const weakest = weakestTopic(missedTopics);
	const text = t("shareText", { count: correctCount });
	const url = `${window.location.origin}${getPathname({ href: "/quiz/score-call", locale })}`;

	async function handleShare() {
		// 分享進行中再按一次會讓 navigator.share 丟 InvalidStateError
		if (isSharing) return;
		setIsSharing(true);
		// 先清空，再次複製時讀屏才會重新讀出結果
		setShareResult(null);
		setShareResult(await shareText({ text, url }, browserShareDeps()));
		setIsSharing(false);
	}

	let shareMessage = "";
	if (shareResult === "copied") shareMessage = tQuiz("daily.shareCopied");
	if (shareResult === "failed") shareMessage = tQuiz("daily.shareFailed");

	return (
		<div className="flex flex-col items-center gap-5 text-center">
			<div>
				<h2 ref={headingRef} tabIndex={-1} className="scroll-mt-32 text-2xl font-bold">
					{t("resultHeading", { count: correctCount })}
				</h2>
				{Math.max(correctCount, previousBest) > 0 && (
					<p className="mt-2 text-muted-foreground">
						{correctCount > previousBest ? t("newBest") : t("best", { count: previousBest })}
					</p>
				)}
			</div>

			<Button size="lg" className="h-11 w-full max-w-xs" onClick={onRetry}>
				{tQuiz("result.retry")}
			</Button>

			{weakest !== null && (
				<p>
					{t("weakSpot", { topic: t(TOPICS[weakest].labelKey) })}{" "}
					<Link
						href={`/#${TOPICS[weakest].anchor}`}
						transitionTypes={["nav-back"]}
						className="font-medium underline underline-offset-4"
					>
						{t(REVIEW_LINK_KEYS[TOPICS[weakest].anchor])}
					</Link>
				</p>
			)}

			<div className="flex w-full max-w-xs flex-col gap-3">
				{/* 與實際送出的內容相同；點一下即全選，供無法自動複製時手動複製 */}
				<p className="rounded-lg border bg-muted px-4 py-3 text-left text-sm break-words whitespace-pre-line select-all">
					{`${text}\n${url}`}
				</p>
				<Button
					variant="secondary"
					// 不用 disabled：分享選單開啟期間按鈕會失去焦點。重複點擊由 handleShare 擋下
					aria-disabled={isSharing}
					className="h-11 w-full aria-disabled:cursor-default aria-disabled:text-foreground/50"
					onClick={() => void handleShare()}
				>
					{tQuiz("daily.share")}
				</Button>
				<p role="status" className="min-h-5 text-sm text-muted-foreground">
					{shareMessage}
				</p>
			</div>
		</div>
	);
}
