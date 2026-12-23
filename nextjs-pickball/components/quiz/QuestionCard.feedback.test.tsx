import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QuestionCard } from "./QuestionCard";
import type { ShuffledQuestion } from "@/data/quiz/questions";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";

const CORRECT_INDEX = 2;
const WRONG_INDEX = 0;

const QUESTION_ZH: ShuffledQuestion = {
	id: "fixture-feedback",
	type: "multiple-choice",
	guideAnchor: "court",
	text: "測試題目",
	options: ["選項甲", "選項乙", "選項丙", "選項丁"],
	shuffledCorrectIndex: CORRECT_INDEX,
	explanation: "測試解說內容",
};

const QUESTION_EN: ShuffledQuestion = {
	id: "fixture-feedback",
	type: "multiple-choice",
	guideAnchor: "court",
	text: "Fixture question",
	options: ["Option A", "Option B", "Option C", "Option D"],
	shuffledCorrectIndex: CORRECT_INDEX,
	explanation: "Fixture explanation",
};

function buildCard(question: ShuffledQuestion, phase: "answering" | "revealed", selectedOption: number | null) {
	return (
		<QuestionCard
			question={question}
			questionNumber={3}
			total={10}
			phase={phase}
			selectedOption={selectedOption}
			onSelect={vi.fn()}
			onNext={vi.fn()}
			isLastQuestion={false}
		/>
	);
}

/** 取四顆選項按鈕：揭曉後最後面還有一顆「下一題」，不屬於選項。 */
function getOptionButtons(): HTMLElement[] {
	return screen.getAllByRole("button").slice(0, 4);
}

function getOptionTexts(): (string | null)[] {
	return getOptionButtons().map((button) => button.textContent);
}

/** 各選項內對輔助技術隱藏的圖示數與圖示總數。 */
function getIconCounts(): { hidden: number; all: number }[] {
	return getOptionButtons().map((button) => ({
		hidden: button.querySelectorAll('svg[aria-hidden="true"]').length,
		all: button.querySelectorAll("svg").length,
	}));
}

function getStatusTexts(): (string | null)[] {
	return [...screen.getByRole("status").querySelectorAll("p")].map((paragraph) => paragraph.textContent);
}

describe("QuestionCard 作答回饋", () => {
	it("答錯時正確選項標示正確答案，所選選項標示你的答案", () => {
		render(buildCard(QUESTION_ZH, "revealed", WRONG_INDEX));

		expect(getOptionTexts()).toEqual([
			`選項甲 ${zh.quiz.yourAnswerBadge}`,
			"選項乙",
			`選項丙 ${zh.quiz.correctAnswerBadge}`,
			"選項丁",
		]);
		expect(getIconCounts()).toEqual([
			{ hidden: 1, all: 1 },
			{ hidden: 0, all: 0 },
			{ hidden: 1, all: 1 },
			{ hidden: 0, all: 0 },
		]);
	});

	it("答對時只有正確選項帶標示", () => {
		render(buildCard(QUESTION_ZH, "revealed", CORRECT_INDEX));

		expect(getOptionTexts()).toEqual(["選項甲", "選項乙", `選項丙 ${zh.quiz.correctAnswerBadge}`, "選項丁"]);
		expect(screen.queryByText(zh.quiz.yourAnswerBadge)).toBeNull();
	});

	it("揭曉前狀態區為空，揭曉後先寫作答結果再接解說", () => {
		const cases = [
			{ selectedOption: CORRECT_INDEX, feedback: zh.quiz.correctFeedback },
			{ selectedOption: WRONG_INDEX, feedback: zh.quiz.incorrectFeedback },
		];

		for (const { selectedOption, feedback } of cases) {
			const { rerender, unmount } = render(buildCard(QUESTION_ZH, "answering", null));
			const status = screen.getByRole("status");
			expect(status.textContent).toBe("");
			expect(getOptionTexts()).toEqual(QUESTION_ZH.options);

			rerender(buildCard(QUESTION_ZH, "revealed", selectedOption));
			// 必須是同一個元素：容器與內容同時掛載時，讀屏不一定會念出。
			expect(screen.getByRole("status")).toBe(status);
			expect(getStatusTexts()).toEqual([feedback, `${zh.quiz.explanationLabel}${QUESTION_ZH.explanation}`]);
			unmount();
		}
	});

	it("揭曉後選項以 aria-disabled 停用而不使用 disabled", () => {
		const { rerender } = render(buildCard(QUESTION_ZH, "answering", null));
		for (const button of getOptionButtons()) {
			expect(button.getAttribute("aria-disabled")).not.toBe("true");
			expect(button.hasAttribute("disabled")).toBe(false);
		}

		rerender(buildCard(QUESTION_ZH, "revealed", WRONG_INDEX));
		for (const button of getOptionButtons()) {
			expect(button.getAttribute("aria-disabled")).toBe("true");
			expect(button.hasAttribute("disabled")).toBe(false);
		}
	});

	it("英文語系下選項標示與作答結果為英文", () => {
		setTestLocale("en");

		const { container, rerender } = render(buildCard(QUESTION_EN, "revealed", WRONG_INDEX));
		expect(getOptionTexts()).toEqual([
			`Option A ${en.quiz.yourAnswerBadge}`,
			"Option B",
			`Option C ${en.quiz.correctAnswerBadge}`,
			"Option D",
		]);
		expect(getStatusTexts()[0]).toBe(en.quiz.incorrectFeedback);
		expect(container.textContent).not.toMatch(CJK_PATTERN);

		rerender(buildCard(QUESTION_EN, "revealed", CORRECT_INDEX));
		expect(getStatusTexts()[0]).toBe(en.quiz.correctFeedback);
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});
});
