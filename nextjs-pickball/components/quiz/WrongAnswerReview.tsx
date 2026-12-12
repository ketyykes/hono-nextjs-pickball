"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { WrongAnswer } from "@/hooks/useQuiz";
import { getDisplayOptions } from "./QuestionCard";

interface WrongAnswerReviewProps {
	wrongAnswers: readonly WrongAnswer[];
}

export function WrongAnswerReview({ wrongAnswers }: WrongAnswerReviewProps) {
	const t = useTranslations("quiz");
	const headingId = useId();

	if (wrongAnswers.length === 0) return null;

	return (
		<section aria-labelledby={headingId} className="flex flex-col gap-4 text-left">
			<h2 id={headingId} className="text-xl font-semibold">
				{t("result.reviewHeading")}
			</h2>
			<ol className="flex flex-col gap-4">
				{wrongAnswers.map(({ question, selectedOption }) => {
					const options = getDisplayOptions(question, [t("trueOption"), t("falseOption")]);
					return (
						<li key={question.id} className="flex flex-col gap-3 rounded-lg border px-4 py-4 break-words">
							<p className="font-semibold leading-snug">{question.text}</p>
							{/* 配色沿用 QuestionCard 揭曉後的語意：所選錯誤答案紅色、正解綠色。 */}
							<p className="rounded-lg border border-red-500 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 dark:bg-red-950 dark:text-red-200">
								<span className="font-semibold">{t("result.yourAnswerLabel")}</span>
								{options[selectedOption]}
							</p>
							<p className="rounded-lg border border-green-500 bg-green-50 px-4 py-3 text-sm font-medium text-green-800 dark:bg-green-950 dark:text-green-200">
								<span className="font-semibold">{t("result.correctAnswerLabel")}</span>
								{options[question.shuffledCorrectIndex]}
							</p>
							<p className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200">
								<span className="font-semibold">{t("explanationLabel")}</span>
								{question.explanation}
							</p>
							{/* 測驗狀態只在記憶體，同分頁離開再回來會重新抽題；另開分頁才能保留結果頁。 */}
							<Link
								href={`/#${question.guideAnchor}`}
								target="_blank"
								rel="noopener noreferrer"
								className="self-start text-sm font-medium underline underline-offset-4"
							>
								{t.rich("result.reviewRuleLink", {
									srOnly: (chunks) => <span className="sr-only">{chunks}</span>,
								})}
							</Link>
						</li>
					);
				})}
			</ol>
		</section>
	);
}
