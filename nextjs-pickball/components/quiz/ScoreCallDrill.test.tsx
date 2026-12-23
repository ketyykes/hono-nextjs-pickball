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
const FIRST_SCORED_ANSWER = "8-2";
const SCORED_KEYS = ["1", "2", "3", "1", "2", "3", "1"];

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
		vi.restoreAllMocks();
		resetTestLocale();
	});

	it("第一題顯示報分、這一球輸贏、欄位說明與三個選項", () => {
		renderDrill();

		expect(screen.getByText("練習題 1／3，不計分")).not.toBeNull();
		expect(heading().textContent).toBe("單打，現在報 2-1 發球方輸了這一球。 下一球怎麼報？");
		expect(screen.getByText(zh.scoreCall.hintSingles)).not.toBeNull();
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
	});

	it("刷新紀錄時立即寫入，儲存不可用時仍可練習", () => {
		renderDrill();
		finishPractice();
		fireEvent.click(button(FIRST_SCORED_ANSWER));
		expect(localStorage.getItem(BEST_KEY)).toBe("1");
		cleanup();

		localStorage.clear();
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new DOMException("", "QuotaExceededError");
		});
		renderDrill();
		finishPractice();
		answer(FIRST_SCORED_ANSWER);
		fireEvent.click(button(zh.scoreCall.finish));
		fireEvent.click(button(zh.result.retry));
		fireEvent.click(button(zh.scoreCall.finish));
		expect(document.body.textContent).toContain("這台裝置的最佳紀錄是 1 題");
	});

	it("結束這一輪可提前看成績", () => {
		renderDrill();
		expect(screen.queryByRole("button", { name: zh.scoreCall.finish })).toBeNull();
		finishPractice();
		answer(FIRST_SCORED_ANSWER);
		fireEvent.click(button(zh.scoreCall.finish));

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
