import { describe, expect, it } from "vitest";

import { QUESTION_BANK, type Question, type ShuffledQuestion } from "@/data/quiz/questions";
import { QUESTION_BANK_EN } from "@/data/quiz/questions.en";
import { getChallengeNumber, getDailyQuestions } from "./challenge";

// 25 題固定題庫：編號為 5 的倍數是是非題（其中 10 的倍數敘述正確），其餘為正解在第一個選項的單選題
const FIXED_BANK: readonly Question[] = Array.from({ length: 25 }, (_, index): Question => {
	const position = index + 1;
	const base = {
		id: `q${String(position).padStart(2, "0")}`,
		guideAnchor: "court",
		text: `question ${position}`,
		explanation: `explanation ${position}`,
	};
	if (position % 5 === 0) {
		return { ...base, type: "true-false", correct: position % 10 === 0 };
	}
	return { ...base, type: "multiple-choice", options: ["a", "b", "c", "d"], correctIndex: 0 };
});

interface ExpectedQuestion {
	id: string;
	/** 選項順序；是非題沒有 options，為 null */
	options: string | null;
	shuffledCorrectIndex: number;
}

function summarize(question: ShuffledQuestion): ExpectedQuestion {
	return {
		id: question.id,
		options: "options" in question ? question.options.join("") : null,
		shuffledCorrectIndex: question.shuffledCorrectIndex,
	};
}

// 寫死的期望值。轉紅代表所有日期的題目都變了，要檢查實作，不可改這裡
const EXPECTED_QUESTIONS: Record<number, ExpectedQuestion[]> = {
	1: [
		{ id: "q13", options: "dacb", shuffledCorrectIndex: 1 },
		{ id: "q03", options: "cbad", shuffledCorrectIndex: 2 },
		{ id: "q09", options: "adcb", shuffledCorrectIndex: 0 },
		{ id: "q16", options: "dabc", shuffledCorrectIndex: 1 },
		{ id: "q14", options: "abcd", shuffledCorrectIndex: 0 },
	],
	2: [
		{ id: "q24", options: "bacd", shuffledCorrectIndex: 1 },
		{ id: "q15", options: null, shuffledCorrectIndex: 1 },
		{ id: "q23", options: "bacd", shuffledCorrectIndex: 1 },
		{ id: "q20", options: null, shuffledCorrectIndex: 0 },
		{ id: "q25", options: null, shuffledCorrectIndex: 1 },
	],
	6: [
		{ id: "q20", options: null, shuffledCorrectIndex: 0 },
		{ id: "q14", options: "bdca", shuffledCorrectIndex: 3 },
		{ id: "q04", options: "bdac", shuffledCorrectIndex: 2 },
		{ id: "q17", options: "cabd", shuffledCorrectIndex: 1 },
		{ id: "q10", options: null, shuffledCorrectIndex: 0 },
	],
};

function idsOfDays(challengeNumbers: readonly number[]): string[] {
	return challengeNumbers.flatMap((number) => getDailyQuestions(FIXED_BANK, number).map((question) => question.id));
}

/** 把洗牌後的選項換算回原題庫的選項索引，才能跨語系比對；是非題為 null。 */
function originalOptionIndices(bank: readonly Question[], shuffled: ShuffledQuestion): number[] | null {
	const original = bank.find((question) => question.id === shuffled.id);
	if (original?.type !== "multiple-choice" || !("options" in shuffled)) return null;
	return shuffled.options.map((option) => original.options.indexOf(option));
}

describe("每日挑戰的編號與出題", () => {
	it("挑戰編號依台北時間午夜換日", () => {
		const cases: ReadonlyArray<readonly [string, number]> = [
			["2026-12-21T00:00:00+08:00", 1],
			["2026-12-21T23:59:59.999+08:00", 1],
			["2026-12-22T00:00:00+08:00", 2],
			["2027-01-01T00:00:00+08:00", 12],
			["2026-12-20T12:00:00+08:00", 1],
			["2026-12-21T16:00:00Z", 2],
		];
		for (const [time, expected] of cases) {
			expect(getChallengeNumber(Date.parse(time)), time).toBe(expected);
		}
	});

	it("同一編號的題目與選項順序固定", () => {
		for (const [number, expected] of Object.entries(EXPECTED_QUESTIONS)) {
			const questions = getDailyQuestions(FIXED_BANK, Number(number));
			expect(questions.map(summarize), `編號 ${number}`).toEqual(expected);
		}
	});

	it("五天輪完題庫且不重複，下一輪順序不同", () => {
		const firstCycle = idsOfDays([1, 2, 3, 4, 5]);
		const secondCycle = idsOfDays([6, 7, 8, 9, 10]);

		for (const ids of [firstCycle, secondCycle]) {
			expect(ids).toHaveLength(25);
			expect(new Set(ids).size).toBe(25);
		}
		expect(secondCycle).not.toEqual(firstCycle);
	});

	it("中英題庫同一天的題目與選項順序相同", () => {
		for (let number = 1; number <= 10; number++) {
			const zh = getDailyQuestions(QUESTION_BANK, number);
			const en = getDailyQuestions(QUESTION_BANK_EN, number);

			expect(zh, `編號 ${number}`).toHaveLength(5);
			expect(en.map((question) => question.id), `編號 ${number}`).toEqual(zh.map((question) => question.id));
			expect(
				en.map((question) => question.shuffledCorrectIndex),
				`編號 ${number}`,
			).toEqual(zh.map((question) => question.shuffledCorrectIndex));
			expect(
				en.map((question) => originalOptionIndices(QUESTION_BANK_EN, question)),
				`編號 ${number}`,
			).toEqual(zh.map((question) => originalOptionIndices(QUESTION_BANK, question)));
		}
	});
});
