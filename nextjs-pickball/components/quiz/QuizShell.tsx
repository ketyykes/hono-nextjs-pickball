"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useQuiz, type CreateQuestions } from "@/hooks/useQuiz";
import type { Question } from "@/data/quiz/questions";
import { QuestionCard } from "@/components/quiz/QuestionCard";
import { ResultScreen } from "@/components/quiz/ResultScreen";
import { WrongAnswerReview } from "@/components/quiz/WrongAnswerReview";

export interface QuizChallenge {
	createQuestions: CreateQuestions;
	/** 上次作答到一半時已選的選項索引，從下一題接續。 */
	initialChoices: readonly number[];
	/** 每選完一題時呼叫，參數為到目前為止每題所選的選項索引。 */
	onAnswer: (choices: number[]) => void;
	/** 放在結果頁鼓勵文字與按鈕之間的內容。 */
	renderSummary: (answers: readonly boolean[]) => ReactNode;
}

interface QuizShellProps {
	questionBank: readonly Question[];
	/** 每日挑戰：固定題組、只作答一次。未提供時為隨機 10 題的練習。 */
	challenge?: QuizChallenge;
}

export function QuizShell({ questionBank, challenge }: QuizShellProps) {
	const t = useTranslations("quiz");
	const {
		questions,
		currentIndex,
		phase,
		selectedOption,
		answers,
		choices,
		wrongAnswers,
		selectOption,
		nextQuestion,
		retryWrong,
		restart,
	} = useQuiz(questionBank, challenge?.createQuestions, challenge?.initialChoices);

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
					onRestart={challenge ? undefined : restart}
					onRetryWrong={!challenge && wrongAnswers.length > 0 ? retryWrong : undefined}
				>
					{challenge?.renderSummary(answers)}
				</ResultScreen>
				<WrongAnswerReview wrongAnswers={wrongAnswers} />
			</>
		);
	}

	const isLastQuestion = currentIndex === total - 1;
	const answeredCount = currentIndex + (phase === "revealed" ? 1 : 0);
	const progressPercent = (answeredCount / total) * 100;

	function handleSelect(index: number) {
		// 選完就通知，不等「下一題」或「看結果」：看過正解後關掉頁面，也不能重新作答這一題。
		if (phase === "answering") challenge?.onAnswer([...choices, index]);
		selectOption(index);
	}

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
				onSelect={handleSelect}
				onNext={nextQuestion}
				isLastQuestion={isLastQuestion}
			/>
		</div>
	);
}
