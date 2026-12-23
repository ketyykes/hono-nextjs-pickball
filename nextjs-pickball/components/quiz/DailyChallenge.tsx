"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
// 題庫只能以型別匯入：題庫由呼叫端（server 端頁面依語系選定）傳入，
// 否則所有語系的題庫都會被打進 client bundle。
import type { Question, ShuffledQuestion } from "@/data/quiz/questions";
import { DailyResultSummary } from "@/components/quiz/DailyResultSummary";
import { QuizShell } from "@/components/quiz/QuizShell";
import { ResultScreen } from "@/components/quiz/ResultScreen";
import { WrongAnswerReview } from "@/components/quiz/WrongAnswerReview";
import { collectWrongAnswers } from "@/hooks/useQuiz";
import { DAILY_QUESTION_COUNT, getChallengeNumber, getDailyQuestions } from "@/lib/quiz/daily/challenge";
import {
	canReplaceProgress,
	currentStreak,
	recordResult,
	withdrawResult,
	type DailyRecord,
	type DailyResult,
} from "@/lib/quiz/daily/record";
import {
	clearDailyProgress,
	loadDailyProgress,
	loadDailyRecord,
	saveDailyProgress,
	saveDailyRecord,
} from "@/lib/quiz/daily/storage";

interface DailyChallengeProps {
	questionBank: readonly Question[];
}

/** 所選索引都在題目的選項範圍內；是非題固定兩個選項。 */
function fitQuestions(questions: readonly ShuffledQuestion[], choices: readonly number[]): boolean {
	return choices.every((choice, index) => {
		const question = questions[index];
		return choice < ("options" in question ? question.options.length : 2);
	});
}

/** 讀取紀錄；當天的作答對不上題組（例如當天更動題庫）時無法重看成績，當作今天還沒完成，連續天數不歸零。 */
function loadUsableRecord(questions: readonly ShuffledQuestion[], challengeNumber: number): DailyRecord {
	const record = loadDailyRecord();
	const { last } = record;
	return last?.number === challengeNumber && !fitQuestions(questions, last.choices) ? withdrawResult(record) : record;
}

/** 讀取作答進度；當天的作答對不上題組時當作沒有進度。 */
function loadUsableProgress(questions: readonly ShuffledQuestion[], challengeNumber: number): DailyResult | null {
	const progress = loadDailyProgress();
	return progress?.number === challengeNumber && !fitQuestions(questions, progress.choices) ? null : progress;
}

/** 每日挑戰：當天沒做過就出題，做到一半就接續，做過就直接顯示成績。會讀日期與 `localStorage`，只能在 `ssr: false` 之下渲染。 */
export function DailyChallenge({ questionBank }: DailyChallengeProps) {
	const t = useTranslations("quiz.daily");
	// 編號在載入時決定後就不再變：作答中跨過午夜，仍算開始的那一天。
	const [challengeNumber] = useState(() => getChallengeNumber(Date.now()));
	const [questions] = useState(() => getDailyQuestions(questionBank, challengeNumber));
	const [record, setRecord] = useState(() => loadUsableRecord(questions, challengeNumber));
	const [initialChoices] = useState(() => {
		const progress = loadUsableProgress(questions, challengeNumber);
		return progress?.number === challengeNumber ? progress.choices : [];
	});
	// 只看載入當下：完成後 record 也會變成今天，但畫面要留在 QuizShell，讓使用者看完最後一題的解說。
	const [savedChoices] = useState(() => (record.last?.number === challengeNumber ? record.last.choices : null));
	const streak = currentStreak(record, challengeNumber);

	function handleAnswer(choices: number[]) {
		const today = getChallengeNumber(Date.now());
		const result: DailyResult = { number: challengeNumber, choices };
		if (choices.length < DAILY_QUESTION_COUNT) {
			// 重新讀取再比對：另一個分頁可能已有進度，蓋掉它會讓看過正解的題目在重新載入後能重選。
			if (canReplaceProgress(loadUsableProgress(questions, challengeNumber), result, today)) {
				saveDailyProgress(result);
			}
			return;
		}
		// 重新讀取而不用 state：另一個分頁可能已經完成今天的挑戰，先完成的那次才算。
		const next = recordResult(loadUsableRecord(questions, challengeNumber), result, today);
		saveDailyRecord(next);
		// 題庫變動使當天的結果被撤回時，殘留的前 4 題會被當成有效進度。
		clearDailyProgress(challengeNumber);
		setRecord(next);
	}

	function renderSummary(answers: readonly boolean[]) {
		// 摘要只在完成後出現，顯示完成當時的連續天數。
		// 不用 streak：紀錄屬於較新的編號時（另一個分頁已完成隔天的挑戰）它會是 0。
		return (
			<DailyResultSummary
				challengeNumber={challengeNumber}
				answers={answers}
				streak={record.streak}
				bestStreak={record.bestStreak}
			/>
		);
	}

	function renderSavedResult(choices: readonly number[]) {
		const answers = questions.map((question, index) => choices[index] === question.shuffledCorrectIndex);
		return (
			<>
				<ResultScreen correctCount={answers.filter(Boolean).length} total={questions.length}>
					{renderSummary(answers)}
				</ResultScreen>
				<WrongAnswerReview wrongAnswers={collectWrongAnswers({ questions, answers, choices })} />
			</>
		);
	}

	return (
		<div className="flex flex-col gap-6">
			<p className="flex flex-wrap gap-x-3 text-sm font-medium">
				<span>{t("number", { challenge: challengeNumber })}</span>
				{streak > 0 && <span className="text-muted-foreground">{t("streak", { count: streak })}</span>}
			</p>
			{savedChoices === null ? (
				<QuizShell
					questionBank={questionBank}
					challenge={{
						createQuestions: () => questions,
						initialChoices,
						onAnswer: handleAnswer,
						renderSummary,
					}}
				/>
			) : (
				renderSavedResult(savedChoices)
			)}
		</div>
	);
}
