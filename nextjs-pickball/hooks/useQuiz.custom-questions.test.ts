import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Question, ShuffledQuestion } from "@/data/quiz/questions";
import { useQuiz } from "./useQuiz";

// 題庫比題組多，才分得出題目是由出題函式決定還是另外抽的
const BANK: readonly Question[] = Array.from({ length: 12 }, (_, index): Question => ({
	id: `bank-${index + 1}`,
	type: "true-false",
	guideAnchor: "court",
	text: `bank question ${index + 1}`,
	correct: true,
	explanation: `bank explanation ${index + 1}`,
}));

const CUSTOM_QUESTIONS: ShuffledQuestion[] = [
	{
		id: "custom-1",
		type: "multiple-choice",
		guideAnchor: "court",
		text: "custom question 1",
		options: ["a", "b", "c", "d"],
		explanation: "custom explanation 1",
		shuffledCorrectIndex: 2,
	},
	{
		id: "custom-2",
		type: "true-false",
		guideAnchor: "court",
		text: "custom question 2",
		correct: true,
		explanation: "custom explanation 2",
		shuffledCorrectIndex: 0,
	},
	{
		id: "custom-3",
		type: "multiple-choice",
		guideAnchor: "court",
		text: "custom question 3",
		options: ["a", "b", "c", "d"],
		explanation: "custom explanation 3",
		shuffledCorrectIndex: 3,
	},
];

describe("useQuiz 由呼叫端提供出題函式", () => {
	it("提供出題函式時以其題組出題，重新開始時再次使用", () => {
		const createQuestions = vi.fn((bank: readonly Question[]) => (bank === BANK ? CUSTOM_QUESTIONS : []));
		const { result } = renderHook(() => useQuiz(BANK, createQuestions));

		expect(result.current.questions).toEqual(CUSTOM_QUESTIONS);
		expect(result.current.choices).toEqual([]);

		// 第 2 題選錯，其餘選對
		for (const choice of [2, 1, 3]) {
			act(() => result.current.selectOption(choice));
			act(() => result.current.nextQuestion());
		}
		expect(result.current.phase).toBe("finished");
		expect(result.current.answers).toEqual([true, false, true]);
		expect(result.current.choices).toEqual([2, 1, 3]);

		createQuestions.mockClear();
		act(() => result.current.restart());

		expect(createQuestions).toHaveBeenCalledWith(BANK);
		expect(result.current.questions).toEqual(CUSTOM_QUESTIONS);
		expect(result.current.phase).toBe("answering");
		expect(result.current.choices).toEqual([]);
	});

	it("提供已選的索引時從下一題接續，重新開始時不沿用", () => {
		const { result } = renderHook(() => useQuiz(BANK, () => CUSTOM_QUESTIONS, [2, 1]));

		expect(result.current.currentIndex).toBe(2);
		expect(result.current.phase).toBe("answering");
		expect(result.current.answers).toEqual([true, false]);
		expect(result.current.choices).toEqual([2, 1]);

		act(() => result.current.restart());

		expect(result.current.currentIndex).toBe(0);
		expect(result.current.answers).toEqual([]);
		expect(result.current.choices).toEqual([]);
	});
});
