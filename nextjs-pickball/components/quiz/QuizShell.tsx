"use client";

import { useTranslations } from "next-intl";
import { useQuiz } from "@/hooks/useQuiz";
import type { Question } from "@/data/quiz/questions";
import { QuestionCard } from "@/components/quiz/QuestionCard";
import { ResultScreen } from "@/components/quiz/ResultScreen";
import { WrongAnswerReview } from "@/components/quiz/WrongAnswerReview";

interface QuizShellProps {
	questionBank: readonly Question[];
}

export function QuizShell({ questionBank }: QuizShellProps) {
	const t = useTranslations("quiz");
	const {
		questions,
		currentIndex,
		phase,
		selectedOption,
		answers,
		wrongAnswers,
		selectOption,
		nextQuestion,
		retryWrong,
		restart,
	} = useQuiz(questionBank);

	const total = questions.length;
	const correctCount = answers.filter(Boolean).length;

	if (phase === "finished") {
		return (
			<>
				<ResultScreen
					correctCount={correctCount}
					total={total}
					onRestart={restart}
					onRetryWrong={wrongAnswers.length > 0 ? retryWrong : undefined}
				/>
				<WrongAnswerReview wrongAnswers={wrongAnswers} />
			</>
		);
	}

	const currentQuestion = questions[currentIndex];
	const isLastQuestion = currentIndex === total - 1;
	const answeredCount = currentIndex + (phase === "revealed" ? 1 : 0);
	const progressPercent = (answeredCount / total) * 100;

	return (
		<div className="flex flex-col gap-4">
			<div
				role="progressbar"
				aria-label={t("progressBarLabel")}
				aria-valuemin={0}
				aria-valuemax={total}
				aria-valuenow={answeredCount}
				className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
			>
				<div
					className="h-full rounded-full bg-primary transition-all duration-300"
					style={{ width: `${progressPercent}%` }}
				/>
			</div>

			<QuestionCard
				question={currentQuestion}
				questionNumber={currentIndex + 1}
				total={total}
				phase={phase}
				selectedOption={selectedOption}
				onSelect={selectOption}
				onNext={nextQuestion}
				isLastQuestion={isLastQuestion}
			/>
		</div>
	);
}
