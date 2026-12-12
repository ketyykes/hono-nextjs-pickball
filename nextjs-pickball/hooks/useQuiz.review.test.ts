import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useQuiz, type UseQuizReturn } from "./useQuiz";
import type { Question, ShuffledQuestion } from "@/data/quiz/questions";

// 測試題庫在檔內產生，不依賴任一語系的題庫內容：
// 單選與是非各 6 題，id、題幹與單選題的每個選項都互不相同，才分得出洗牌前後是哪一題的哪個選項。
function buildFixtureBank(): readonly Question[] {
	const bank: Question[] = [];
	for (let i = 1; i <= 6; i++) {
		bank.push({
			id: `fixture-${String(i).padStart(2, "0")}`,
			type: "multiple-choice",
			guideAnchor: "court",
			text: `fixture multiple choice ${i}`,
			options: [`q${i} option a`, `q${i} option b`, `q${i} option c`, `q${i} option d`],
			correctIndex: i % 4,
			explanation: `fixture explanation ${i}`,
		});
	}
	for (let i = 7; i <= 12; i++) {
		bank.push({
			id: `fixture-${String(i).padStart(2, "0")}`,
			type: "true-false",
			guideAnchor: "serve",
			text: `fixture true false ${i}`,
			correct: i % 2 === 0,
			explanation: `fixture explanation ${i}`,
		});
	}
	return bank;
}

type Hook = { result: { current: UseQuizReturn } };

function wrongIndexOf(q: ShuffledQuestion): number {
	return q.shuffledCorrectIndex === 0 ? 1 : 0;
}

// 把目前這一輪從頭答到結束；wrongAt 內的題序（0 起算）選錯誤選項，其餘選正解。
// 回傳每一題實際選的索引，供比對 selectedOption。
function playRound(hook: Hook, wrongAt: readonly number[]): number[] {
	const total = hook.result.current.questions.length;
	const chosen: number[] = [];
	for (let i = 0; i < total; i++) {
		const q = hook.result.current.questions[i];
		const pick = wrongAt.includes(i) ? wrongIndexOf(q) : q.shuffledCorrectIndex;
		chosen.push(pick);
		act(() => { hook.result.current.selectOption(pick); });
		act(() => { hook.result.current.nextQuestion(); });
	}
	return chosen;
}

// 單選題取選項文字，是非題沒有 options，回傳 null。
function optionsOf(q: ShuffledQuestion): string[] | null {
	return "options" in q ? q.options : null;
}

describe("useQuiz 錯題記錄與只重考錯題", () => {
	it("結束時依作答順序列出答錯的題目與所選選項", () => {
		const bank = buildFixtureBank();
		const hook = renderHook(() => useQuiz(bank));
		const questions = hook.result.current.questions;

		const chosen = playRound(hook, [0, 2]);

		expect(hook.result.current.phase).toBe("finished");
		const wrong = hook.result.current.wrongAnswers;
		expect(wrong).toHaveLength(2);
		expect(wrong[0].question).toBe(questions[0]);
		expect(wrong[1].question).toBe(questions[2]);
		expect(wrong[0].selectedOption).toBe(chosen[0]);
		expect(wrong[1].selectedOption).toBe(chosen[2]);
	});

	it("全部答對時沒有錯題", () => {
		const bank = buildFixtureBank();
		const hook = renderHook(() => useQuiz(bank));

		playRound(hook, []);

		expect(hook.result.current.phase).toBe("finished");
		expect(hook.result.current.wrongAnswers).toEqual([]);
	});

	it("只重考錯題以本輪答錯的題目開始新一輪", () => {
		const bank = buildFixtureBank();
		const hook = renderHook(() => useQuiz(bank));
		// 錯題一定要同時含單選與是非：抽 10 題時兩種題型至少各 4 題，一定挑得出來。
		const qs = hook.result.current.questions;
		const mcAt = qs.flatMap((q, i) => ("options" in q ? [i] : []));
		const tfAt = qs.flatMap((q, i) => ("options" in q ? [] : [i]));
		const wrongAt = [mcAt[0], tfAt[0], mcAt[1]].sort((a, b) => a - b);
		const before = wrongAt.map((i) => {
			const q = qs[i];
			const options = optionsOf(q);
			return {
				id: q.id,
				options: options ? [...options] : null,
				correctText: options ? options[q.shuffledCorrectIndex] : null,
				shuffledCorrectIndex: q.shuffledCorrectIndex,
			};
		});

		playRound(hook, wrongAt);
		expect(hook.result.current.phase).toBe("finished");
		// 防止分支被悄悄跳過：兩種題型都要真的出現在錯題裡。
		expect(before.some((b) => b.options)).toBe(true);
		expect(before.some((b) => !b.options)).toBe(true);
		// Math.random 為 0 時 Fisher-Yates 會讓 4 個選項全部換位，
		// 沒重洗或沒同步 shuffledCorrectIndex 都會穩定失敗。只包住重考這一次呼叫。
		const spy = vi.spyOn(Math, "random").mockReturnValue(0);
		act(() => { hook.result.current.retryWrong(); });
		spy.mockRestore();

		const state = hook.result.current;
		expect(state.questions.map((q) => q.id)).toEqual(before.map((b) => b.id));
		expect(state.questions).toHaveLength(3);
		expect(state.currentIndex).toBe(0);
		expect(state.phase).toBe("answering");
		expect(state.selectedOption).toBeNull();
		expect(state.answers).toEqual([]);
		expect(state.wrongAnswers).toEqual([]);

		state.questions.forEach((q, i) => {
			const prev = before[i];
			const options = optionsOf(q);
			if (prev.options === null) {
				// 是非題：選項固定，正解索引不變
				expect(options).toBeNull();
				expect(q.shuffledCorrectIndex).toBe(prev.shuffledCorrectIndex);
			} else {
				// 單選題：選項集合相同，洗牌後正解索引仍指向原正解文字
				expect(options).not.toBeNull();
				expect([...options!].sort()).toEqual([...prev.options].sort());
				expect(options).not.toEqual(prev.options);
				expect(options![q.shuffledCorrectIndex]).toBe(prev.correctText);
			}
		});
	});

	it("重考輪結束後只列出再次答錯的題目，且可再重考", () => {
		const bank = buildFixtureBank();
		const hook = renderHook(() => useQuiz(bank));

		playRound(hook, [1, 4, 7]);
		act(() => { hook.result.current.retryWrong(); });
		expect(hook.result.current.questions).toHaveLength(3);
		const retryQuestions = hook.result.current.questions;

		const chosen = playRound(hook, [0, 2]);

		expect(hook.result.current.phase).toBe("finished");
		expect(hook.result.current.wrongAnswers.map((w) => w.question.id)).toEqual([
			retryQuestions[0].id,
			retryQuestions[2].id,
		]);
		// 重考時所選記錄要清空，否則會對到上一輪的選項。
		expect(hook.result.current.wrongAnswers.map((w) => w.selectedOption)).toEqual([
			chosen[0],
			chosen[2],
		]);

		act(() => { hook.result.current.retryWrong(); });

		expect(hook.result.current.questions).toHaveLength(2);
		expect(hook.result.current.questions.map((q) => q.id)).toEqual([
			retryQuestions[0].id,
			retryQuestions[2].id,
		]);
	});

	it("尚未結束或沒有錯題時只重考錯題不動作", () => {
		const bank = buildFixtureBank();
		const hook = renderHook(() => useQuiz(bank));

		// ① 作答中
		const questionsAnswering = hook.result.current.questions;
		const idsAnswering = questionsAnswering.map((q) => q.id);
		act(() => { hook.result.current.retryWrong(); });
		expect(hook.result.current.questions).toBe(questionsAnswering);
		expect(hook.result.current.questions.map((q) => q.id)).toEqual(idsAnswering);
		expect(hook.result.current.currentIndex).toBe(0);
		expect(hook.result.current.phase).toBe("answering");

		// ② 全部答對、已結束，沒有錯題可重考
		playRound(hook, []);
		expect(hook.result.current.phase).toBe("finished");
		const questionsFinished = hook.result.current.questions;
		const idsFinished = questionsFinished.map((q) => q.id);
		act(() => { hook.result.current.retryWrong(); });
		expect(hook.result.current.questions).toBe(questionsFinished);
		expect(hook.result.current.questions.map((q) => q.id)).toEqual(idsFinished);
		expect(hook.result.current.phase).toBe("finished");
	});

	it("重考錯題後再試一次仍從題庫抽 10 題", () => {
		const bank = buildFixtureBank();
		const bankIds = new Set(bank.map((q) => q.id));
		const hook = renderHook(() => useQuiz(bank));

		playRound(hook, [0, 3]);
		act(() => { hook.result.current.retryWrong(); });
		expect(hook.result.current.questions).toHaveLength(2);
		act(() => { hook.result.current.restart(); });

		const state = hook.result.current;
		const ids = state.questions.map((q) => q.id);
		expect(ids).toHaveLength(10);
		const outside = ids.filter((id) => !bankIds.has(id));
		expect(outside, `不屬於測試題庫的題目：${outside.join(", ")}`).toEqual([]);
		expect(state.phase).toBe("answering");
		expect(state.wrongAnswers).toEqual([]);
	});
});
