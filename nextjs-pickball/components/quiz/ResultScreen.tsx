"use client";

import type { ReactNode, Ref } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { BicepsFlexed, BookOpen, Trophy, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ResultScreenProps {
	correctCount: number;
	total: number;
	/** 未提供時不顯示「再試一次」。 */
	onRestart?: () => void;
	/** 有值代表本輪有錯題可重考；未提供時不顯示按鈕。 */
	onRetryWrong?: () => void;
	/** 分數區，供進入結果頁後移動焦點。 */
	scoreRef?: Ref<HTMLDivElement>;
	/** 放在鼓勵文字與按鈕之間的內容。 */
	children?: ReactNode;
}

type EncouragementKey = "encouragementHigh" | "encouragementMedium" | "encouragementLow";

function getEncouragement(correct: number, total: number): { key: EncouragementKey; Icon: LucideIcon } {
	const ratio = correct / total;
	if (ratio >= 0.8) return { key: "encouragementHigh", Icon: Trophy };
	if (ratio >= 0.5) return { key: "encouragementMedium", Icon: BicepsFlexed };
	return { key: "encouragementLow", Icon: BookOpen };
}

export function ResultScreen({
	correctCount,
	total,
	onRestart,
	onRetryWrong,
	scoreRef,
	children,
}: ResultScreenProps) {
	const t = useTranslations("quiz");
	const { key: encouragementKey, Icon: EncouragementIcon } = getEncouragement(correctCount, total);

	return (
		<div className="flex flex-col items-center gap-8 py-8 text-center">
			<div
				ref={scoreRef}
				role="group"
				aria-label={t("result.scoreSummary", { correct: correctCount, total })}
				tabIndex={-1}
				className="flex scroll-mt-20 flex-col items-center gap-2"
			>
				<p className="text-6xl font-bold tabular-nums">
					{correctCount}
					<span className="text-3xl font-normal text-muted-foreground"> / {total}</span>
				</p>
				<p className="text-muted-foreground">{t("result.scoreLabel", { count: correctCount })}</p>
			</div>

			<p className="inline-flex items-center gap-2 text-lg font-medium">
				{t(`result.${encouragementKey}`)}
				<EncouragementIcon className="size-5" />
			</p>

			{children}

			<div className="flex w-full max-w-xs flex-col gap-3">
				{onRestart && (
					<Button onClick={onRestart} size="lg" className="w-full">
						{t("result.retry")}
					</Button>
				)}
				{onRetryWrong && (
					<Button onClick={onRetryWrong} variant="secondary" size="lg" className="w-full">
						{t("result.retryWrong")}
					</Button>
				)}
				<Button variant="outline" size="lg" className="w-full" asChild>
					<Link href="/scoreboard" transitionTypes={["nav-forward"]}>{t("result.openScoreboard")}</Link>
				</Button>
				<Button variant="outline" size="lg" className="w-full" asChild>
					<Link href="/">{t("result.backToGuide")}</Link>
				</Button>
			</div>
		</div>
	);
}
