import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ShuffledQuestion } from "@/data/quiz/questions";
import zh from "@/messages/zh-TW.json";
import { DailyResultSummary } from "./DailyResultSummary";
import { QuestionCard } from "./QuestionCard";

const QUESTION: ShuffledQuestion = {
	id: "fixture-focus",
	type: "multiple-choice",
	guideAnchor: "court",
	text: "測試題目",
	options: ["選項甲", "選項乙", "選項丙", "選項丁"],
	shuffledCorrectIndex: 2,
	explanation: "測試解說內容",
};

// 整顆按鈕變淡時，焦點框會跟著變淡；disabled: 的按鈕無法取得焦點，不列入
function opacityClasses(element: HTMLElement): string[] {
	return Array.from(element.classList).filter((className) => /^(?!disabled:)(?:[^:]+:)*opacity-/.test(className));
}

describe("測驗的焦點框", () => {
	afterEach(() => {
		Reflect.deleteProperty(navigator, "share");
	});

	it("揭曉後的選項不淡化焦點框", () => {
		render(
			<QuestionCard
				question={QUESTION}
				questionNumber={1}
				total={5}
				phase="revealed"
				selectedOption={0}
				onSelect={vi.fn()}
				onNext={vi.fn()}
				isLastQuestion={false}
			/>,
		);

		for (const option of QUESTION.options) {
			const button = screen.getByRole("button", { name: new RegExp(`^${option}`) });
			expect(opacityClasses(button), option).toEqual([]);
		}
	});

	it("分享進行中的按鈕不淡化焦點框", async () => {
		const user = userEvent.setup();
		// 分享選單保持開啟，按鈕停在進行中的狀態
		Object.defineProperty(navigator, "share", {
			configurable: true,
			value: () => new Promise<void>(() => {}),
		});
		render(<DailyResultSummary challengeNumber={42} answers={[true]} streak={1} bestStreak={1} />);

		const button = screen.getByRole("button", { name: zh.quiz.daily.share });
		await user.click(button);

		expect(button.getAttribute("aria-disabled")).toBe("true");
		expect(opacityClasses(button)).toEqual([]);
	});
});
