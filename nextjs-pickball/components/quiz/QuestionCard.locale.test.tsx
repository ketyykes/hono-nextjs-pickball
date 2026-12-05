import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QuestionCard } from "./QuestionCard";
import { QUESTION_BANK } from "@/data/quiz/questions";
import { QUESTION_BANK_EN } from "@/data/quiz/questions.en";
import type { Question, ShuffledQuestion } from "@/data/quiz/questions";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";

/** 取題庫中第一題指定題型的題目，並補上洗牌後的正解索引（不洗牌，讓期望值固定）。 */
function pickShuffled(bank: readonly Question[], type: Question["type"]): ShuffledQuestion {
	const question = bank.find((q) => q.type === type);
	if (!question) {
		throw new Error(`題庫中找不到 ${type} 題`);
	}
	if (question.type === "true-false") {
		return { ...question, shuffledCorrectIndex: question.correct ? 0 : 1 };
	}
	return { ...question, shuffledCorrectIndex: question.correctIndex };
}

function renderCard(question: ShuffledQuestion, phase: "answering" | "revealed", isLastQuestion: boolean) {
	return render(
		<QuestionCard
			question={question}
			questionNumber={3}
			total={10}
			phase={phase}
			selectedOption={null}
			onSelect={vi.fn()}
			onNext={vi.fn()}
			isLastQuestion={isLastQuestion}
		/>,
	);
}

describe("QuestionCard 語系", () => {
	it("英文語系下題號、是非選項、解說標籤與按鈕為英文", () => {
		setTestLocale("en");
		const trueFalse = pickShuffled(QUESTION_BANK_EN, "true-false");
		const multipleChoice = pickShuffled(QUESTION_BANK_EN, "multiple-choice");
		if (multipleChoice.type !== "multiple-choice") {
			throw new Error("樣本應為單選題");
		}

		const answering = renderCard(trueFalse, "answering", false);
		expect(screen.getByText("Question 3 of 10")).toBeTruthy();
		const optionTexts = screen.getAllByRole("button").map((button) => button.textContent);
		expect(optionTexts).toEqual(["True", "False"]);
		expect(answering.container.textContent).not.toMatch(CJK_PATTERN);
		answering.unmount();

		const revealed = renderCard(trueFalse, "revealed", false);
		const explanation = screen.getByText("Explanation:", { exact: false }).parentElement;
		expect(explanation?.textContent).toBe(`Explanation: ${trueFalse.explanation}`);
		expect(screen.getByRole("button", { name: "Next question" })).toBeTruthy();
		expect(revealed.container.textContent).not.toMatch(CJK_PATTERN);
		revealed.unmount();

		const last = renderCard(trueFalse, "revealed", true);
		expect(screen.getByRole("button", { name: "See results" })).toBeTruthy();
		expect(last.container.textContent).not.toMatch(CJK_PATTERN);
		last.unmount();

		const choice = renderCard(multipleChoice, "answering", false);
		const choiceTexts = screen.getAllByRole("button").map((button) => button.textContent);
		expect(choiceTexts).toEqual(multipleChoice.options);
		expect(choice.container.textContent).not.toMatch(CJK_PATTERN);
	});

	// regression guard：翻譯化之前中文就是這些字，這個 it 在實作前即綠，用來鎖住 ICU 題號與原 JSX 逐字相同
	it("中文語系下題號、是非選項、解說標籤與按鈕文字不變", () => {
		const trueFalse = pickShuffled(QUESTION_BANK, "true-false");

		const answering = renderCard(trueFalse, "answering", false);
		expect(screen.getByText("第 3 題，共 10 題")).toBeTruthy();
		const optionTexts = screen.getAllByRole("button").map((button) => button.textContent);
		expect(optionTexts).toEqual(["正確", "錯誤"]);
		answering.unmount();

		const revealed = renderCard(trueFalse, "revealed", false);
		const explanation = screen.getByText("解說：").parentElement;
		expect(explanation?.textContent).toBe(`解說：${trueFalse.explanation}`);
		expect(screen.getByRole("button", { name: "下一題" })).toBeTruthy();
		revealed.unmount();

		renderCard(trueFalse, "revealed", true);
		expect(screen.getByRole("button", { name: "看結果" })).toBeTruthy();
	});
});
