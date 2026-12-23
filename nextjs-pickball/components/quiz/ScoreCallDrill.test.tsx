import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { createSeededRandom } from "@/tests/helpers/seeded-random";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { ScoreCallDrill } from "./ScoreCallDrill";

const zh = zhMessages.quiz;
const en = enMessages.quiz;
const BEST_KEY = "quiz:score-call:best:v1";

// 種子 2 從練習題開始時的題目，寫死在 test-plan 的表格
const PRACTICE_CHOICES = ["1-3", "4-4-2", "0-2-2"];
const FIRST_SCORED_ANSWER = "4-4";
const SCORED_KEYS = ["1", "3", "2", "3", "1", "2", "2"];
const SCORED_REASONS: Record<number, string> = {
	4: zh.scoreCall.reasonSecondServer,
	6: zh.scoreCall.reasonSideOut,
};

// 種子 20 從計分題開始時，前 12 題的正解；第 11、13 題為發球側題，第 11 題的正解是右側
const ANSWERS_BEFORE_SIDE = ["4-4", "4-0", "7-4-2", "8-3-1", "1-2-2", "5-5-2", "3-6-1", "0-4-1", "0-0-1", "10-11-1"];
const ANSWER_BETWEEN_SIDES = "9-6-2";
const SIDE_HEADINGS = {
	"zh-TW": "雙打，現在報 3-6-1 這一球是從左側發的（以面向球網為準）。 發球方贏了這一球。 下一球從哪一側發？",
	en: "Doubles: the score is 3-6-1 This serve came from the left, as the server faces the net. The serving side won this rally. Which side does the next serve come from?",
} as const;

function renderDrill() {
	return render(<ScoreCallDrill random={createSeededRandom(2)} />);
}

function button(name: string): HTMLButtonElement {
	return screen.getByRole<HTMLButtonElement>("button", { name });
}

function heading(): HTMLElement {
	return screen.getByRole("heading", { level: 2 });
}

function answer(option: string, nextName: string = zh.nextQuestion): void {
	fireEvent.click(button(option));
	fireEvent.click(button(nextName));
}

function finishPractice(nextName?: string): void {
	for (const choice of PRACTICE_CHOICES) answer(choice, nextName);
}

function optionButtons(): HTMLButtonElement[] {
	return screen.getAllByRole<HTMLButtonElement>("button").filter((element) => /\d-\d/.test(element.textContent ?? ""));
}

describe("報分練習", () => {
	beforeEach(() => localStorage.clear());
	afterEach(() => {
		cleanup();
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
		resetTestLocale();
	});

	it("第一題顯示報分、這一球輸贏、欄位說明與三個選項", () => {
		renderDrill();

		expect(screen.getByText("練習題 1／3，不計分")).not.toBeNull();
		expect(heading().textContent).toBe("單打，現在報 2-1 發球方輸了這一球。 下一球怎麼報？");
		// 欄位說明在標題外，要連到標題，焦點移到題目時才讀得到
		const hint = screen.getByText(zh.scoreCall.hintSingles);
		expect(heading().getAttribute("aria-describedby")).toBe(hint.id);
		const options = screen.getAllByRole("button");
		expect(options).toEqual(["1-3", "1-2", "2-1"].map((name) => button(name)));
		// 剛載入時不搶焦點
		expect(document.activeElement).toBe(document.body);
	});

	it("答對與答錯都顯示結果與原因，答錯時標出正解", () => {
		renderDrill();
		const status = screen.getByRole("status");
		expect(status.textContent).toBe("");

		fireEvent.click(button("1-3"));
		expect(status.textContent).toContain("答錯了，正確答案是 1-2");
		expect(status.textContent).toContain(zh.scoreCall.reasonSinglesSideOut);
		expect(button("1-2 正確答案")).not.toBeNull();
		expect(button("1-3 你的答案")).not.toBeNull();
		expect(optionButtons().map((option) => [option.disabled, option.getAttribute("aria-disabled")])).toEqual([
			[false, "true"],
			[false, "true"],
			[false, "true"],
		]);

		fireEvent.click(button(zh.nextQuestion));
		fireEvent.click(button("3-4-2"));
		expect(screen.getByRole("status").textContent).toContain(zh.correctFeedback);
		expect(screen.getByRole("status").textContent).toContain(zh.scoreCall.reasonPoint);
	});

	it("數字鍵作答後焦點移到下一題，換題後移到題目", () => {
		renderDrill();
		const drill = screen.getByRole("group", { name: zh.scoreCall.heading });
		const nextButton = () => screen.queryByRole("button", { name: zh.nextQuestion });

		// 焦點在練習區外、組合鍵與沒有對應選項的數字都不作答
		fireEvent.keyDown(document.body, { key: "1" });
		drill.focus();
		fireEvent.keyDown(drill, { key: "1", ctrlKey: true });
		fireEvent.keyDown(drill, { key: "4" });
		// 按住不放的重複事件不作答，否則會連續跳過好幾題
		fireEvent.keyDown(drill, { key: "1", repeat: true });
		expect(nextButton()).toBeNull();

		fireEvent.keyDown(drill, { key: "2" });
		expect(nextButton()).not.toBeNull();
		expect(document.activeElement).toBe(nextButton());

		fireEvent.click(button(zh.nextQuestion));
		expect(document.activeElement).toBe(heading());
		expect(heading().textContent).toContain("2-4-2");
	});

	it("答錯三題後顯示答對題數、最佳紀錄與最常錯的類別", () => {
		renderDrill();
		finishPractice();
		const drill = screen.getByRole("group", { name: zh.scoreCall.heading });
		for (const [index, key] of SCORED_KEYS.entries()) {
			fireEvent.keyDown(drill, { key });
			if (index in SCORED_REASONS) {
				expect(screen.getByRole("status").textContent, `計分 ${index + 1}`).toContain(SCORED_REASONS[index]);
			}
			if (index < SCORED_KEYS.length - 1) fireEvent.click(button(zh.nextQuestion));
		}
		expect(screen.queryByRole("button", { name: zh.scoreCall.finish })).toBeNull();
		fireEvent.click(button(zh.seeResults));

		expect(heading().textContent).toBe("這一輪答對 4 題");
		expect(document.activeElement).toBe(heading());
		expect(document.body.textContent).toContain(zh.scoreCall.newBest);
		expect(document.body.textContent).toContain("最常錯的是「雙打換邊發球」。");
		expect(localStorage.getItem(BEST_KEY)).toBe("4");
	});

	it("再試一次直接出計分題且不再出練習題", () => {
		renderDrill();
		finishPractice();
		answer(FIRST_SCORED_ANSWER);
		fireEvent.click(button(zh.scoreCall.finish));
		fireEvent.click(button(zh.result.retry));

		expect(screen.getByText("答對 0 題，再錯 3 題就結束")).not.toBeNull();
		expect(heading().textContent).toMatch(/現在報 \d+-\d+ 發球方/);
		expect(document.activeElement).toBe(heading());
	});

	it("有最佳紀錄時跳過練習題", () => {
		localStorage.setItem(BEST_KEY, "5");
		renderDrill();

		expect(screen.getByText("答對 0 題，再錯 3 題就結束")).not.toBeNull();
		expect(document.body.textContent).not.toContain("練習題");

		// 分數較低時不可蓋掉原本的紀錄
		fireEvent.click(button(FIRST_SCORED_ANSWER));
		expect(screen.getByRole("status").textContent).toContain(zh.correctFeedback);
		expect(localStorage.getItem(BEST_KEY)).toBe("5");
	});

	it("發球側題顯示這一球從哪一側發，選項與原因依語系顯示", () => {
		for (const [locale, messages] of [["zh-TW", zh], ["en", en]] as const) {
			setTestLocale(locale);
			localStorage.setItem(BEST_KEY, "5");
			const text = messages.scoreCall;
			const { container } = render(<ScoreCallDrill random={createSeededRandom(20)} />);
			for (const correct of ANSWERS_BEFORE_SIDE) answer(correct, messages.nextQuestion);

			// 發球側寫在標題內，焦點移到題目時才讀得到
			expect(heading().textContent, locale).toBe(SIDE_HEADINGS[locale]);
			expect(document.activeElement, locale).toBe(heading());
			expect(button(text.left), locale).not.toBeNull();
			fireEvent.keyDown(heading(), { key: "3" });
			expect(screen.getByRole("status").textContent, locale).toBe("");
			fireEvent.keyDown(heading(), { key: "2" });
			expect(button(`${text.right} ${messages.correctAnswerBadge}`), locale).not.toBeNull();
			expect(screen.getByRole("status").textContent, locale).toBe(messages.correctFeedback + text.reasonSidePoint);
			fireEvent.click(button(messages.nextQuestion));

			answer(ANSWER_BETWEEN_SIDES, messages.nextQuestion);
			fireEvent.click(button(text.right));
			expect(button(`${text.left} ${messages.correctAnswerBadge}`), locale).not.toBeNull();
			expect(screen.getByRole("status").textContent, locale).toContain(text.reasonSideSecondServer);
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("刷新紀錄時立即寫入，儲存不可用時仍可練習", () => {
		renderDrill();
		finishPractice();
		fireEvent.click(button(FIRST_SCORED_ANSWER));
		expect(localStorage.getItem(BEST_KEY)).toBe("1");
		cleanup();

		localStorage.clear();
		const setItem = vi.fn(() => {
			throw new DOMException("", "QuotaExceededError");
		});
		vi.stubGlobal("localStorage", { getItem: () => null, setItem });
		renderDrill();
		finishPractice();
		answer(FIRST_SCORED_ANSWER);
		fireEvent.click(button(zh.scoreCall.finish));
		fireEvent.click(button(zh.result.retry));
		fireEvent.click(button(zh.scoreCall.finish));
		expect(document.body.textContent).toContain("這台裝置的最佳紀錄是 1 題");
		expect(setItem).toHaveBeenCalled();
	});

	it("結束這一輪可提前看成績", () => {
		renderDrill();
		expect(screen.queryByRole("button", { name: zh.scoreCall.finish })).toBeNull();
		finishPractice();
		answer(FIRST_SCORED_ANSWER);
		// 放在題目之前，不與「下一題」相鄰，連點「下一題」才不會誤按
		const finishButton = button(zh.scoreCall.finish);
		expect(finishButton.compareDocumentPosition(heading()) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
		fireEvent.click(finishButton);

		expect(heading().textContent).toBe("這一輪答對 1 題");
	});

	it("英文語系的題目、回饋與成績為英文", () => {
		setTestLocale("en");
		const { container } = renderDrill();
		const steps = [
			() => {},
			...PRACTICE_CHOICES.flatMap((choice) => [
				() => fireEvent.click(button(choice)),
				() => fireEvent.click(button(en.nextQuestion)),
			]),
			() => answer(FIRST_SCORED_ANSWER, en.nextQuestion),
			() => fireEvent.click(button(en.scoreCall.finish)),
		];
		for (const [index, step] of steps.entries()) {
			step();
			expect(container.textContent, `第 ${index} 步`).not.toMatch(CJK_PATTERN);
		}
		expect(heading().textContent).toBe("1 correct call this round");
	});
});
