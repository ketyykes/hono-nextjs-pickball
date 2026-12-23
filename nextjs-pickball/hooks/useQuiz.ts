"use client";

import { useState } from "react";
// 題庫只能以型別匯入：題庫由呼叫端（server 端頁面依語系選定）傳入，
// 否則所有語系的題庫都會被打進 client bundle。
import type { Question, ShuffledQuestion } from "@/data/quiz/questions";
import { shuffleArray, shuffleOptions, toShuffledQuestion } from "@/lib/quiz/shuffle";

const QUIZ_SIZE = 10;

/** 由題庫產生一輪的題組；題數以回傳的題組為準。 */
export type CreateQuestions = (bank: readonly Question[]) => ShuffledQuestion[];

/** 從傳入的題庫抽 QUIZ_SIZE 題並洗牌選項。 */
function buildShuffledQuestions(bank: readonly Question[]): ShuffledQuestion[] {
	return shuffleArray(bank)
		.slice(0, QUIZ_SIZE)
		.map((question) => toShuffledQuestion(question));
}

type QuizPhase = "answering" | "revealed" | "finished";

export interface WrongAnswer {
	question: ShuffledQuestion;
	selectedOption: number;
}

interface QuizState {
	questions: ShuffledQuestion[];
	currentIndex: number;
	phase: QuizPhase;
	selectedOption: number | null;
	answers: boolean[];
	// 與 answers 平行，記錄每題所選的選項索引：結果頁的「你的答案」需要，answers 只有對錯。
	choices: number[];
}

// 錯題由 questions、answers、choices 衍生，不另存一份，避免狀態不同步。
export function collectWrongAnswers({
	questions,
	answers,
	choices,
}: {
	questions: readonly ShuffledQuestion[];
	answers: readonly boolean[];
	choices: readonly number[];
}): WrongAnswer[] {
	return answers.flatMap((isCorrect, i) =>
		isCorrect ? [] : [{ question: questions[i], selectedOption: choices[i] }],
	);
}

function createInitialState(
	bank: readonly Question[],
	createQuestions: CreateQuestions,
	initialChoices: readonly number[],
): QuizState {
	const questions = createQuestions(bank);
	return {
		questions,
		currentIndex: initialChoices.length,
		phase: "answering",
		selectedOption: null,
		answers: initialChoices.map((choice, index) => choice === questions[index].shuffledCorrectIndex),
		choices: [...initialChoices],
	};
}

export interface UseQuizReturn {
	questions: ShuffledQuestion[];
	currentIndex: number;
	phase: QuizPhase;
	selectedOption: number | null;
	answers: boolean[];
	/** 每題所選的選項索引，與 answers 平行。 */
	choices: number[];
	/** 本輪已作答且答錯的題目，依作答順序。 */
	wrongAnswers: WrongAnswer[];
	selectOption: (index: number) => void;
	nextQuestion: () => void;
	/** 只在 finished 且有錯題時生效：以本輪答錯的題目開始新一輪。 */
	retryWrong: () => void;
	restart: () => void;
}

// initialChoices 為接續作答時已選的索引，題數必須少於題組；重新開始時不沿用。
// bank 視為掛載期間不變：換語系會重新掛載整棵測驗樹，所以不另寫「bank 改變時重抽」。
export function useQuiz(
	bank: readonly Question[],
	createQuestions: CreateQuestions = buildShuffledQuestions,
	initialChoices: readonly number[] = [],
): UseQuizReturn {
	const [state, setState] = useState<QuizState>(() => createInitialState(bank, createQuestions, initialChoices));

	function selectOption(index: number) {
		// guard 必須讀 updater 內最新的 s.phase，避免同一 render 的 closure 連呼時漏擋。
		setState((s) => {
			if (s.phase !== "answering") return s;
			const isCorrect = index === s.questions[s.currentIndex].shuffledCorrectIndex;
			return {
				...s,
				phase: "revealed",
				selectedOption: index,
				answers: [...s.answers, isCorrect],
				choices: [...s.choices, index],
			};
		});
	}

	function nextQuestion() {
		// guard 與 isLast 一起搬進 updater，確保決策依據是最新的 s 而非 closure 快照。
		setState((s) => {
			if (s.phase !== "revealed") return s;
			const isLast = s.currentIndex === s.questions.length - 1;
			return {
				...s,
				currentIndex: isLast ? s.currentIndex : s.currentIndex + 1,
				phase: isLast ? "finished" : "answering",
				selectedOption: null,
			};
		});
	}

	function retryWrong() {
		// guard 寫在 updater 內讀最新 state：結果頁連點時第二次呼叫看到的已是新一輪的 answering。
		setState((s) => {
			if (s.phase !== "finished") return s;
			const wrong = collectWrongAnswers(s);
			if (wrong.length === 0) return s;
			// 題目順序不洗，才能與錯題回顧的列表對照；選項要洗，才不是在背位置。
			// 是非題的兩個選項固定，原物件不需變動；單選題建立新物件，不改動原題目。
			const questions = wrong.map(({ question: q }): ShuffledQuestion =>
				"options" in q ? { ...q, ...shuffleOptions(q.options, q.shuffledCorrectIndex) } : q,
			);
			return {
				questions,
				currentIndex: 0,
				phase: "answering",
				selectedOption: null,
				answers: [],
				choices: [],
			};
		});
	}

	function restart() {
		setState(() => createInitialState(bank, createQuestions, []));
	}

	return {
		questions: state.questions,
		currentIndex: state.currentIndex,
		phase: state.phase,
		selectedOption: state.selectedOption,
		answers: state.answers,
		choices: state.choices,
		wrongAnswers: collectWrongAnswers(state),
		selectOption,
		nextQuestion,
		retryWrong,
		restart,
	};
}
