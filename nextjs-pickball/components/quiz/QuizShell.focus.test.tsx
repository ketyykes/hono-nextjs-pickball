import { StrictMode } from "react";
import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QuizShell } from "./QuizShell";
import type { Question } from "@/data/quiz/questions";
import zh from "@/messages/zh-TW.json";

// 測試題庫在檔內產生，不依賴任一語系的題庫內容：
// 題幹與選項都互不相同，才能以畫面文字反查是哪一題、哪個是正解。
const BANK = Array.from({ length: 12 }, (_, i) => ({
	id: `fixture-${i + 1}`,
	type: "multiple-choice" as const,
	guideAnchor: "court" as const,
	text: `fixture question ${i + 1}`,
	options: [`q${i + 1} option a`, `q${i + 1} option b`, `q${i + 1} option c`, `q${i + 1} option d`],
	correctIndex: i % 4,
	explanation: `fixture explanation ${i + 1}`,
})) satisfies readonly Question[];

/** 目前題目的標題；結果頁的錯題回顧標題也是 h2，只能在作答中使用。 */
function getQuestionHeading(): HTMLElement {
	return screen.getByRole("heading", { level: 2 });
}

/** 以目前題幹查回測試題庫，取得正解與其中一個錯誤選項的文字。 */
function getCurrentAnswers(): { correct: string; wrong: string } {
	const questionText = getQuestionHeading().textContent;
	const question = BANK.find((item) => item.text === questionText);
	if (!question) throw new Error(`測試題庫找不到題目：${questionText}`);
	const correct = question.options[question.correctIndex];
	const wrong = question.options.find((option) => option !== correct);
	if (wrong === undefined) throw new Error(`找不到錯誤選項：${questionText}`);
	return { correct, wrong };
}

/** 作答目前這一題並按「下一題」（最後一題則按「看結果」）。 */
function answerCurrent(pickWrong: boolean): void {
	const { correct, wrong } = getCurrentAnswers();
	fireEvent.click(screen.getByRole("button", { name: pickWrong ? wrong : correct }));
	const seeResults = screen.queryByRole("button", { name: zh.quiz.seeResults });
	fireEvent.click(seeResults ?? screen.getByRole("button", { name: zh.quiz.nextQuestion }));
}

/** 答完一輪 10 題，前 2 題選錯、其餘選正解，停在結果頁。 */
function finishRoundWithTwoWrong(): void {
	for (let i = 0; i < 10; i++) answerCurrent(i < 2);
}

/** happy-dom 的 focus() 不檢查元素能否聚焦，所以一併確認 tabindex，否則真實瀏覽器會聚焦失敗。 */
function expectFocused(target: HTMLElement): void {
	expect(document.activeElement).toBe(target);
	expect(target.getAttribute("tabindex")).toBe("-1");
}

describe("QuizShell 焦點移動", () => {
	// regression guard：加入時即綠。必須包 StrictMode 讓 effect 重跑，
	// 否則改成「是否首次執行」的旗標寫法時這個測試不會轉紅。
	it("首次載入時不移動焦點", () => {
		const { container } = render(
			<StrictMode>
				<QuizShell questionBank={BANK} />
			</StrictMode>,
		);

		expect(getQuestionHeading()).toBeTruthy();
		expect(container.contains(document.activeElement)).toBe(false);
	});

	// regression guard：加入時即綠。選項不再用 disabled 擋點擊，改由 useQuiz 的守衛負責。
	it("揭曉後再點其他選項不改變作答結果", () => {
		render(<QuizShell questionBank={BANK} />);
		const { correct, wrong } = getCurrentAnswers();
		const wrongOption = screen.getByRole("button", { name: wrong });
		const correctOption = screen.getByRole("button", { name: correct });

		fireEvent.click(wrongOption);
		fireEvent.click(correctOption);

		expect(wrongOption.textContent).toBe(`${wrong} ${zh.quiz.yourAnswerBadge}`);
		expect(correctOption.textContent).toBe(`${correct} ${zh.quiz.correctAnswerBadge}`);
		expect(screen.getByRole("status").querySelector("p")?.textContent).toBe(zh.quiz.incorrectFeedback);
	});

	it("按下一題後焦點移到新題目標題", () => {
		render(<QuizShell questionBank={BANK} />);
		const firstQuestionText = getQuestionHeading().textContent;

		answerCurrent(false);

		const heading = getQuestionHeading();
		expect(heading.textContent).not.toBe(firstQuestionText);
		expectFocused(heading);
	});

	it("看結果後焦點移到分數區", () => {
		render(<QuizShell questionBank={BANK} />);

		finishRoundWithTwoWrong();

		expectFocused(screen.getByRole("group"));
		const name = zh.quiz.result.scoreSummary.replace("{correct}", "8").replace("{total}", "10");
		expect(screen.getByRole("group", { name })).toBe(document.activeElement);
	});

	it("按只重考錯題或再試一次後焦點移到第一題標題", () => {
		render(<QuizShell questionBank={BANK} />);
		finishRoundWithTwoWrong();

		fireEvent.click(screen.getByRole("button", { name: zh.quiz.result.retryWrong }));
		expectFocused(getQuestionHeading());

		answerCurrent(false);
		answerCurrent(false);
		fireEvent.click(screen.getByRole("button", { name: zh.quiz.result.retry }));
		expectFocused(getQuestionHeading());
	});
});
