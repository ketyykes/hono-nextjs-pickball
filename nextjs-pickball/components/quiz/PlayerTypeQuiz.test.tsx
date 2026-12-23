import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import zh from "@/messages/zh-TW.json";
import { PlayerTypeQuiz, type PlayerTypeQuestionText } from "./PlayerTypeQuiz";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const QUESTION_COUNT = 8;
const OPTION_LETTERS = ["a", "b", "c"] as const;

// 題目在檔內產生：題幹與選項互不相同，才能以畫面文字確認是哪一題
const QUESTIONS: PlayerTypeQuestionText[] = Array.from({ length: QUESTION_COUNT }, (_, index) => ({
	prompt: `題目 ${index + 1}`,
	options: OPTION_LETTERS.map((letter) => `${index + 1}-${letter}`),
}));

function clickOption(questionNumber: number, letter: (typeof OPTION_LETTERS)[number]): void {
	fireEvent.click(screen.getByRole("button", { name: `${questionNumber}-${letter}` }));
}

/** 選擇後等到可以再選：換題後有一小段時間不接受點擊 */
function choose(questionNumber: number, letter: (typeof OPTION_LETTERS)[number]): void {
	clickOption(questionNumber, letter);
	act(() => vi.advanceTimersByTime(1000));
}

function chooseAll(letter: (typeof OPTION_LETTERS)[number]): void {
	for (let number = 1; number <= QUESTION_COUNT; number++) choose(number, letter);
}

function previousButton(): HTMLElement | null {
	return screen.queryByRole("button", { name: zh.quiz.type.previous });
}

/** 題號、題目、三個選項與進度條都屬於指定的那一題。 */
function expectQuestion(number: number): void {
	expect(screen.getByText(`第 ${number} 題，共 ${QUESTION_COUNT} 題`)).toBeTruthy();
	expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(`題目 ${number}`);
	const names = screen.getAllByRole("button").map((button) => button.textContent);
	expect(names.slice(0, 3)).toEqual([`${number}-a`, `${number}-b`, `${number}-c`]);
	const progress = screen.getByRole("progressbar", { name: "測驗進度" });
	expect(progress.getAttribute("aria-valuenow")).toBe(String(number - 1));
	expect(progress.getAttribute("aria-valuemax")).toBe(String(QUESTION_COUNT));
}

/** happy-dom 的 focus() 不檢查元素能否聚焦，所以一併確認 tabindex。 */
function expectHeadingFocused(text: string): void {
	const heading = screen.getByRole("heading", { level: 2 });
	expect(heading.textContent).toBe(text);
	expect(document.activeElement).toBe(heading);
	expect(heading.getAttribute("tabindex")).toBe("-1");
}

describe("球友類型測驗的作答", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		window.localStorage.clear();
		window.sessionStorage.clear();
	});

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
		push.mockReset();
	});

	it("選擇後直接到下一題並更新題號與進度", () => {
		render(<PlayerTypeQuiz questions={QUESTIONS} />);
		expectQuestion(1);
		expect(previousButton()).toBeNull();

		choose(1, "b");

		expectQuestion(2);
		expect(previousButton()).not.toBeNull();
		expect(push).not.toHaveBeenCalled();
	});

	it("按上一題後可重新選擇，先前的選擇不計入結果", () => {
		render(<PlayerTypeQuiz questions={QUESTIONS} />);
		choose(1, "a");

		fireEvent.click(screen.getByRole("button", { name: zh.quiz.type.previous }));
		expectQuestion(1);
		expect(previousButton()).toBeNull();

		chooseAll("b");
		expect(push).toHaveBeenCalledOnce();
		expect(push.mock.calls[0][0]).toBe("/quiz/type/head-chef");
	});

	it("換題後立即再點不會選到下一題", () => {
		render(<PlayerTypeQuiz questions={QUESTIONS} />);
		for (let number = 1; number < QUESTION_COUNT - 1; number++) choose(number, "a");

		// 最後一題選完就沒有「上一題」，連點兩下誤選後無法補救
		clickOption(QUESTION_COUNT - 1, "a");
		clickOption(QUESTION_COUNT, "a");
		expectQuestion(QUESTION_COUNT);
		expect(push).not.toHaveBeenCalled();
		expect(screen.getByRole("button", { name: `${QUESTION_COUNT}-a` }).getAttribute("aria-disabled")).toBe("true");

		act(() => vi.advanceTimersByTime(300));
		clickOption(QUESTION_COUNT, "a");
		expect(push).toHaveBeenCalledOnce();
	});

	it("瀏覽器由快取還原已完成的測驗時從第一題重新開始", () => {
		render(<PlayerTypeQuiz questions={QUESTIONS} />);
		const restorePage = (persisted: boolean) => {
			const event = Object.assign(new Event("pageshow"), { persisted });
			act(() => void window.dispatchEvent(event));
		};
		choose(1, "a");
		restorePage(false);
		expectQuestion(2);

		for (let number = 2; number <= QUESTION_COUNT; number++) choose(number, "a");
		restorePage(true);

		expectQuestion(1);
		expect(screen.getByRole("status").textContent).toBe("");
		choose(1, "b");
		expectQuestion(2);
	});

	it("選完最後一題後只導向一次對應的結果頁且不保存作答", () => {
		render(<PlayerTypeQuiz questions={QUESTIONS} />);
		expect(screen.getByRole("status").textContent).toBe("");

		chooseAll("a");
		choose(QUESTION_COUNT, "b");

		expect(push.mock.calls).toEqual([["/quiz/type/pizza-tosser", { transitionTypes: ["nav-forward"] }]]);
		expect(screen.getByRole("status").textContent).toBe(zh.quiz.type.loadingResult);
		expect(previousButton()).toBeNull();
		const options = screen.getAllByRole("button");
		expect(options).toHaveLength(3);
		for (const option of options) {
			expect(option.getAttribute("aria-disabled"), option.textContent ?? "").toBe("true");
			// 整顆按鈕變淡時，焦點框會跟著變淡
			expect(option.className, option.textContent ?? "").not.toContain("opacity-");
		}
		expect(window.localStorage.length).toBe(0);
		expect(window.sessionStorage.length).toBe(0);
	});

	// 必須包 StrictMode 讓 effect 重跑，否則改成「是否首次執行」的寫法時這個測試不會轉紅
	it("首次載入不移動焦點，換題後焦點移到題目標題", () => {
		const { container } = render(
			<StrictMode>
				<PlayerTypeQuiz questions={QUESTIONS} />
			</StrictMode>,
		);
		expect(container.contains(document.activeElement)).toBe(false);

		choose(1, "a");
		expectHeadingFocused("題目 2");

		fireEvent.click(screen.getByRole("button", { name: zh.quiz.type.previous }));
		expectHeadingFocused("題目 1");
	});
});
