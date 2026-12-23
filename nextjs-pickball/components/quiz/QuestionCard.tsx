"use client";

import type { Ref } from "react";
import { useTranslations } from "next-intl";
import { Check, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { ShuffledQuestion } from "@/data/quiz/questions";

interface QuestionCardProps {
	question: ShuffledQuestion;
	questionNumber: number;
	total: number;
	phase: "answering" | "revealed";
	selectedOption: number | null;
	onSelect: (index: number) => void;
	onNext: () => void;
	isLastQuestion: boolean;
	/** 題目標題，供換題後移動焦點。 */
	headingRef?: Ref<HTMLHeadingElement>;
}

export function getDisplayOptions(q: ShuffledQuestion, trueFalseLabels: [string, string]): string[] {
	if (q.type === "true-false") return trueFalseLabels;
	return q.options;
}

function getOptionStyle(
	index: number,
	correctIndex: number,
	selectedOption: number | null,
	phase: "answering" | "revealed",
): string {
	if (phase === "answering") {
		return "border-border bg-background hover:bg-muted hover:border-slate-400";
	}
	if (index === correctIndex) {
		return "border-green-500 bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-200";
	}
	if (index === selectedOption) {
		return "border-red-500 bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200";
	}
	return "border-border bg-background opacity-50";
}

interface AnswerBadgeProps {
	icon: LucideIcon;
	label: string;
}

// 前置空白讓可及名稱不會和選項文字黏在一起；按鈕是 flex 容器，空白不影響版面。
function AnswerBadge({ icon: Icon, label }: AnswerBadgeProps) {
	return (
		<>
			{" "}
			<span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold">
				<Icon className="size-4" />
				{label}
			</span>
		</>
	);
}

export function QuestionCard({
	question,
	questionNumber,
	total,
	phase,
	selectedOption,
	onSelect,
	onNext,
	isLastQuestion,
	headingRef,
}: QuestionCardProps) {
	const t = useTranslations("quiz");
	const options = getDisplayOptions(question, [t("trueOption"), t("falseOption")]);
	const isRevealed = phase === "revealed";
	const isCorrect = selectedOption === question.shuffledCorrectIndex;

	return (
		<div className="flex flex-col gap-6">
			<p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
				{t("progress", { current: questionNumber, total })}
			</p>

			<h2 ref={headingRef} tabIndex={-1} className="scroll-mt-32 text-xl font-semibold leading-snug">
				{question.text}
			</h2>

			<div className="flex flex-col gap-3">
				{options.map((option, index) => {
					const isCorrectOption = isRevealed && index === question.shuffledCorrectIndex;
					const isWrongPick = isRevealed && index === selectedOption && !isCorrectOption;
					return (
						<button
							key={index}
							// 不用 disabled：按下的選項會失去焦點。重複點擊由 useQuiz 的守衛擋下。
							aria-disabled={isRevealed}
							onClick={() => onSelect(index)}
							className={cn(
								"w-full rounded-lg border px-4 py-3 text-left text-sm font-medium transition-colors",
								isRevealed && "flex cursor-default items-center justify-between gap-3",
								getOptionStyle(index, question.shuffledCorrectIndex, selectedOption, phase),
							)}
						>
							<span className="min-w-0">{option}</span>
							{isCorrectOption && <AnswerBadge icon={Check} label={t("correctAnswerBadge")} />}
							{isWrongPick && <AnswerBadge icon={X} label={t("yourAnswerBadge")} />}
						</button>
					);
				})}
			</div>

			{/* 容器在揭曉前就存在，內容變動時讀屏才會可靠地念出。 */}
			<div
				role="status"
				className={
					isRevealed
						? "flex flex-col gap-1 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200"
						: "sr-only"
				}
			>
				{isRevealed && (
					<>
						<p className="font-semibold">{isCorrect ? t("correctFeedback") : t("incorrectFeedback")}</p>
						<p>
							<span className="font-semibold">{t("explanationLabel")}</span>
							{question.explanation}
						</p>
					</>
				)}
			</div>

			{isRevealed && (
				<Button onClick={onNext} className="self-end">
					{isLastQuestion ? t("seeResults") : t("nextQuestion")}
				</Button>
			)}
		</div>
	);
}
