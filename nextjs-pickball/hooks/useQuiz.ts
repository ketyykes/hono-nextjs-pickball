"use client";

import { useState } from "react";
// 題庫只能以型別匯入：題庫由呼叫端（server 端頁面依語系選定）傳入，
// 否則所有語系的題庫都會被打進 client bundle。
import type { Question, ShuffledQuestion, MultipleChoiceQuestion } from "@/data/quiz/questions";

const QUIZ_SIZE = 10;

function shuffleArray<T>(arr: T[]): T[] {
	const result = [...arr];
	for (let i = result.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[result[i], result[j]] = [result[j], result[i]];
	}
	return result;
}

/**
 * 洗牌單選題的選項並回傳洗牌後正解的索引。
 * 初次抽題與「只重考錯題」共用：重考時使用者已看過綠色正解，不重洗就只是在背位置。
 */
function shuffleOptions(options: readonly string[], correctIndex: number) {
	const indices = shuffleArray([...options.keys()]);
	return {
		options: indices.map((i) => options[i]),
		shuffledCorrectIndex: indices.indexOf(correctIndex),
	};
}

/**
 * 從傳入的題庫抽 QUIZ_SIZE 題並洗牌：
 * - multiple-choice：選項 Fisher-Yates 洗牌，shuffledCorrectIndex 同步更新。
 * - true-false：選項固定為「正確在前、錯誤在後」（文字由 QuestionCard 依語系帶入），shuffledCorrectIndex = correct ? 0 : 1。
 */
function buildShuffledQuestions(bank: readonly Question[]): ShuffledQuestion[] {
	const picked = shuffleArray([...bank]).slice(0, QUIZ_SIZE);
	return picked.map((q) => {
		if (q.type === "true-false") {
			return { ...q, shuffledCorrectIndex: q.correct ? 0 : 1 };
		}
		const mc = q as MultipleChoiceQuestion;
		const { correctIndex, ...rest } = mc;
		return { ...rest, ...shuffleOptions(mc.options, correctIndex) };
	});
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
function collectWrongAnswers(s: QuizState): WrongAnswer[] {
	return s.answers.flatMap((isCorrect, i) =>
		isCorrect ? [] : [{ question: s.questions[i], selectedOption: s.choices[i] }],
	);
}

function createInitialState(bank: readonly Question[]): QuizState {
	return {
		questions: buildShuffledQuestions(bank),
		currentIndex: 0,
		phase: "answering",
		selectedOption: null,
		answers: [],
		choices: [],
	};
}

export interface UseQuizReturn {
	questions: ShuffledQuestion[];
	currentIndex: number;
	phase: QuizPhase;
	selectedOption: number | null;
	answers: boolean[];
	/** 本輪已作答且答錯的題目，依作答順序。 */
	wrongAnswers: WrongAnswer[];
	selectOption: (index: number) => void;
	nextQuestion: () => void;
	/** 只在 finished 且有錯題時生效：以本輪答錯的題目開始新一輪。 */
	retryWrong: () => void;
	restart: () => void;
}

// bank 視為掛載期間不變：換語系會重新掛載整棵測驗樹，所以不另寫「bank 改變時重抽」。
export function useQuiz(bank: readonly Question[]): UseQuizReturn {
	const [state, setState] = useState<QuizState>(() => createInitialState(bank));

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
		setState(() => createInitialState(bank));
	}

	return {
		questions: state.questions,
		currentIndex: state.currentIndex,
		phase: state.phase,
		selectedOption: state.selectedOption,
		answers: state.answers,
		wrongAnswers: collectWrongAnswers(state),
		selectOption,
		nextQuestion,
		retryWrong,
		restart,
	};
}
