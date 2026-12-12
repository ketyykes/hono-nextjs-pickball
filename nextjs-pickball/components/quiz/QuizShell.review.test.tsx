import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QuizShell } from "./QuizShell";
import type { Question } from "@/data/quiz/questions";
import zh from "@/messages/zh-TW.json";

// 測試題庫在檔內產生，不依賴任一語系的題庫內容：
// 單選與是非各 6 題，題幹與單選題的每個選項都互不相同，才能以畫面文字反查是哪一題。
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

const BANK = buildFixtureBank();

/** 以題幹查回測試題庫，取得該題的正解文字與全部選項文字（是非題為翻譯檔的「正確」「錯誤」）。 */
function answerTextsOf(questionText: string): { correct: string; options: string[] } {
	const q = BANK.find((item) => item.text === questionText);
	if (!q) throw new Error(`測試題庫找不到題目：${questionText}`);
	if (q.type === "true-false") {
		const options = [zh.quiz.trueOption, zh.quiz.falseOption];
		return { correct: q.correct ? options[0] : options[1], options };
	}
	return { correct: q.options[q.correctIndex], options: q.options };
}

/**
 * 作答目前這一題並前進到下一題（最後一題則看結果），回傳該題題幹。
 * 查題幹的 h2 必須在結果頁出現前使用：錯題回顧的標題也是 h2。
 */
function answerCurrent(pickWrong: boolean): string {
	const questionText = screen.getByRole("heading", { level: 2 }).textContent ?? "";
	const { correct, options } = answerTextsOf(questionText);
	const pick = pickWrong ? options.find((option) => option !== correct) : correct;
	if (pick === undefined) throw new Error(`找不到可選的選項：${questionText}`);

	fireEvent.click(screen.getByRole("button", { name: pick }));
	const seeResults = screen.queryByRole("button", { name: zh.quiz.seeResults });
	fireEvent.click(seeResults ?? screen.getByRole("button", { name: zh.quiz.nextQuestion }));
	return questionText;
}

describe("QuizShell 結果頁的錯題回顧與只重考錯題", () => {
	it("答錯後結果頁列出錯題，只重考錯題只作答這些題目", () => {
		render(<QuizShell questionBank={BANK} />);

		// 前 2 題選錯誤選項、其餘 8 題選正解。
		const missed: string[] = [];
		for (let i = 0; i < 10; i++) {
			const text = answerCurrent(i < 2);
			if (i < 2) missed.push(text);
		}

		expect(screen.getByRole("heading", { name: zh.quiz.result.reviewHeading })).toBeTruthy();
		const items = screen.getAllByRole("listitem");
		expect(items).toHaveLength(2);
		expect(items[0].textContent).toContain(missed[0]);
		expect(items[1].textContent).toContain(missed[1]);

		fireEvent.click(screen.getByRole("button", { name: zh.quiz.result.retryWrong }));

		// 重考輪依原作答順序只出現那 2 題，全部選正解。
		const retried: string[] = [];
		for (let i = 0; i < 2; i++) retried.push(answerCurrent(false));
		expect(retried).toEqual(missed);

		expect(screen.getByText("/ 2")).toBeTruthy();
		expect(screen.queryByRole("heading", { name: zh.quiz.result.reviewHeading })).toBeNull();
		expect(screen.queryByRole("button", { name: zh.quiz.result.retryWrong })).toBeNull();
	});

	it("全部答對時結果頁不顯示錯題回顧與只重考錯題按鈕", () => {
		render(<QuizShell questionBank={BANK} />);

		for (let i = 0; i < 10; i++) answerCurrent(false);

		expect(screen.getByText("/ 10")).toBeTruthy();
		expect(screen.getByRole("button", { name: zh.quiz.result.retry })).toBeTruthy();
		expect(screen.getByRole("link", { name: zh.quiz.result.backToGuide })).toBeTruthy();
		expect(screen.queryByRole("heading", { name: zh.quiz.result.reviewHeading })).toBeNull();
		expect(screen.queryByRole("button", { name: zh.quiz.result.retryWrong })).toBeNull();
	});
});
