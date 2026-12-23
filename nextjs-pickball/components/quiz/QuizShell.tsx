"use client";

import { useEffect, useRef } from "react";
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

	const headingRef = useRef<HTMLHeadingElement>(null);
	const scoreRef = useRef<HTMLDivElement>(null);
	const currentQuestion = questions[currentIndex];
	const currentView = phase === "finished" ? "result" : currentQuestion.id;
	const previousViewRef = useRef(currentView);

	// 換題或進出結果頁時，剛按下的按鈕會卸載，焦點要接到新內容的開頭。
	// 與前一個畫面比較而不是用「是否首次執行」判斷：開發模式的 Strict Mode 會重跑 effect，首次載入也會被搶走焦點。
	useEffect(() => {
		if (previousViewRef.current === currentView) return;
		previousViewRef.current = currentView;
		const target = currentView === "result" ? scoreRef.current : headingRef.current;
		if (!target) return;
		// 瀏覽器自動捲動不保證避開固定導覽列，改由 scrollIntoView 依 scroll-margin 捲動。
		target.focus({ preventScroll: true });
		target.scrollIntoView({ block: "nearest" });
	}, [currentView]);

	if (phase === "finished") {
		return (
			<>
				<ResultScreen
					scoreRef={scoreRef}
					correctCount={correctCount}
					total={total}
					onRestart={restart}
					onRetryWrong={wrongAnswers.length > 0 ? retryWrong : undefined}
				/>
				<WrongAnswerReview wrongAnswers={wrongAnswers} />
			</>
		);
	}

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
				headingRef={headingRef}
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
