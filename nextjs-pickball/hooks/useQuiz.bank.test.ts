import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useQuiz } from "./useQuiz";
import type { Question } from "@/data/quiz/questions";

// 測試題庫在檔內產生，不依賴任一語系的題庫內容：
// 單選與是非各 6 題，id 刻意不與任何真實題庫重疊。
function buildFixtureBank(): readonly Question[] {
	const bank: Question[] = [];
	for (let i = 1; i <= 6; i++) {
		bank.push({
			id: `fixture-${String(i).padStart(2, "0")}`,
			type: "multiple-choice",
			guideAnchor: "court",
			text: `fixture multiple choice ${i}`,
			options: ["a", "b", "c", "d"],
			correctIndex: i % 4,
			explanation: `fixture explanation ${i}`,
		});
	}
	for (let i = 7; i <= 12; i++) {
		bank.push({
			id: `fixture-${String(i).padStart(2, "0")}`,
			type: "true-false",
			guideAnchor: "court",
			text: `fixture true false ${i}`,
			correct: i % 2 === 0,
			explanation: `fixture explanation ${i}`,
		});
	}
	return bank;
}

describe("useQuiz 題庫由呼叫端傳入", () => {
	it("以傳入的題庫抽題", () => {
		const bank = buildFixtureBank();
		const bankIds = new Set(bank.map((q) => q.id));
		const { result } = renderHook(() => useQuiz(bank));

		const ids = result.current.questions.map((q) => q.id);
		expect(ids).toHaveLength(10);
		expect(new Set(ids).size).toBe(10);
		const outside = ids.filter((id) => !bankIds.has(id));
		expect(outside, `不屬於測試題庫的題目：${outside.join(", ")}`).toEqual([]);
	});

	it("restart 後仍從同一份題庫重新抽題", () => {
		const bank = buildFixtureBank();
		const bankIds = new Set(bank.map((q) => q.id));
		const { result } = renderHook(() => useQuiz(bank));

		act(() => { result.current.selectOption(0); });
		act(() => { result.current.nextQuestion(); });
		act(() => { result.current.restart(); });

		const ids = result.current.questions.map((q) => q.id);
		expect(ids).toHaveLength(10);
		const outside = ids.filter((id) => !bankIds.has(id));
		expect(outside, `不屬於測試題庫的題目：${outside.join(", ")}`).toEqual([]);
		expect(result.current.currentIndex).toBe(0);
	});
});
