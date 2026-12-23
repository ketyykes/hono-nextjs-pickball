import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { QUESTION_BANK } from "@/data/quiz/questions";
import { getDailyQuestions } from "@/lib/quiz/daily/challenge";
import type { DailyRecord } from "@/lib/quiz/daily/record";
import zhMessages from "@/messages/zh-TW.json";
import { DailyChallenge } from "./DailyChallenge";
import { getDisplayOptions } from "./QuestionCard";

const zh = zhMessages.quiz;
const KEY = "quiz:daily:v1";
const PROGRESS_KEY = "quiz:daily:progress:v1";

// 時間固定在編號 16 的那一天
const QUESTIONS = getDailyQuestions(QUESTION_BANK, 16);
const CORRECT_CHOICES = QUESTIONS.map((question) => question.shuffledCorrectIndex);
// 第 3 題選錯，其餘選對；每題至少兩個選項，0 與 1 必有一個是錯的
const WRONG_CHOICE = CORRECT_CHOICES[2] === 0 ? 1 : 0;
const ONE_WRONG_CHOICES = CORRECT_CHOICES.map((correct, index) => (index === 2 ? WRONG_CHOICE : correct));

function setTime(time: string): void {
	vi.setSystemTime(new Date(time));
}

function writeRecord(record: DailyRecord): void {
	localStorage.setItem(KEY, JSON.stringify(record));
}

function readRecord(): DailyRecord | null {
	return JSON.parse(localStorage.getItem(KEY) ?? "null") as DailyRecord | null;
}

function currentHeading(): HTMLElement {
	return screen.getByRole("heading", { level: 2 });
}

/** 點選目前這一題的第 index 個選項；選項容器緊接在題幹之後。 */
function pickOption(index: number): void {
	const options = currentHeading().nextElementSibling;
	if (!(options instanceof HTMLElement)) throw new Error("找不到選項容器");
	fireEvent.click(within(options).getAllByRole("button")[index]);
}

/** 由第 from 題（0 起算）依序作答，每題都確認題幹；最後一題停在揭曉畫面，不按「看結果」。 */
function answer(choices: readonly number[], from = 0): void {
	choices.forEach((choice, offset) => {
		const index = from + offset;
		expect(currentHeading().textContent).toBe(QUESTIONS[index].text);
		pickOption(choice);
		if (index < QUESTIONS.length - 1) fireEvent.click(screen.getByRole("button", { name: zh.nextQuestion }));
	});
}

function seeResults(): void {
	fireEvent.click(screen.getByRole("button", { name: zh.seeResults }));
}

/** 結果頁分數區的可及名稱，例如「答對 4 題，共 5 題」。 */
function expectScore(correct: number): void {
	const name = zh.result.scoreSummary.replace("{correct}", String(correct)).replace("{total}", "5");
	const score = screen.getByRole("group", { name });
	expect(score.textContent).toContain(`${correct} / 5`);
}

describe("每日挑戰", () => {
	beforeEach(() => {
		localStorage.clear();
		// 只固定 Date，其餘計時器照常執行
		vi.useFakeTimers({ toFake: ["Date"] });
		setTime("2027-01-05T10:00:00+08:00");
	});

	afterEach(() => {
		vi.useRealTimers();
		localStorage.clear();
	});

	it("選完第 5 題即保存當天結果，結果頁不提供重新作答", () => {
		render(<DailyChallenge questionBank={QUESTION_BANK} />);

		answer(ONE_WRONG_CHOICES.slice(0, 4));
		expect(readRecord()).toBeNull();
		answer(ONE_WRONG_CHOICES.slice(4), 4);

		// 還沒按「看結果」就已保存，且畫面留在最後一題的解說
		expect(readRecord()).toEqual({ last: { number: 16, choices: ONE_WRONG_CHOICES }, streak: 1, bestStreak: 1 });
		expect(currentHeading().textContent).toBe(QUESTIONS[4].text);

		seeResults();

		expectScore(4);
		const items = screen.getAllByRole("listitem");
		expect(items).toHaveLength(1);
		expect(items[0].textContent).toContain(QUESTIONS[2].text);
		expect(screen.queryByRole("button", { name: zh.result.retry })).toBeNull();
		expect(screen.queryByRole("button", { name: zh.result.retryWrong })).toBeNull();
		expect(screen.getByRole("link", { name: zh.daily.practice }).getAttribute("href")).toBe("/quiz");
		expect(screen.getByRole("link", { name: zh.result.openScoreboard })).toBeTruthy();
		expect(screen.getByRole("link", { name: zh.result.backToGuide })).toBeTruthy();
	});

	it("當天已完成時直接顯示成績與錯題回顧，不再出題", () => {
		writeRecord({ last: { number: 16, choices: ONE_WRONG_CHOICES }, streak: 3, bestStreak: 7 });
		render(<DailyChallenge questionBank={QUESTION_BANK} />);

		expectScore(4);
		const items = screen.getAllByRole("listitem");
		expect(items).toHaveLength(1);
		const wrong = QUESTIONS[2];
		const options = getDisplayOptions(wrong, [zh.trueOption, zh.falseOption]);
		expect(items[0].textContent).toContain(wrong.text);
		expect(items[0].textContent).toContain(`${zh.result.yourAnswerLabel}${options[WRONG_CHOICE]}`);
		expect(items[0].textContent).toContain(`${zh.result.correctAnswerLabel}${options[wrong.shuffledCorrectIndex]}`);
		expect(screen.getByText("連續 3 天，最佳 7 天")).toBeTruthy();

		// 沒有進度條與選項，按鈕只剩分享
		expect(screen.queryByRole("progressbar")).toBeNull();
		expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([zh.daily.share]);
	});

	it("答到一半重新載入時從下一題接續，已選的答案不能重選", () => {
		const { unmount } = render(<DailyChallenge questionBank={QUESTION_BANK} />);
		answer(ONE_WRONG_CHOICES.slice(0, 3));
		// 第 3 題選錯後已看到正解，此時重新載入
		unmount();
		const resumed = render(<DailyChallenge questionBank={QUESTION_BANK} />);

		expect(screen.getByText("第 4 題，共 5 題")).toBeTruthy();
		expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("3");
		answer(ONE_WRONG_CHOICES.slice(3), 3);
		seeResults();

		expectScore(4);
		expect(readRecord()?.last).toEqual({ number: 16, choices: ONE_WRONG_CHOICES });

		// 隔天不沿用前一天的進度
		resumed.unmount();
		setTime("2027-01-06T10:00:00+08:00");
		render(<DailyChallenge questionBank={QUESTION_BANK} />);
		expect(screen.getByText("第 1 題，共 5 題")).toBeTruthy();
	});

	it("另一個分頁已保存的進度不會被改寫", () => {
		render(<DailyChallenge questionBank={QUESTION_BANK} />);
		const further = JSON.stringify({ number: 16, choices: ONE_WRONG_CHOICES.slice(0, 3) });
		localStorage.setItem(PROGRESS_KEY, further);

		// 第 3 題所選不同；答到第 4 題時題數已較多，仍不可改寫已選的答案
		answer(CORRECT_CHOICES.slice(0, 4));

		expect(localStorage.getItem(PROGRESS_KEY)).toBe(further);
	});

	it("停在前一天的分頁不覆蓋今天的進度", () => {
		render(<DailyChallenge questionBank={QUESTION_BANK} />);
		setTime("2027-01-06T10:00:00+08:00");
		const today = JSON.stringify({ number: 17, choices: [0, 0, 0] });
		localStorage.setItem(PROGRESS_KEY, today);

		answer(CORRECT_CHOICES.slice(0, 1));

		expect(localStorage.getItem(PROGRESS_KEY)).toBe(today);
	});

	it("當天所選索引對不上題目時重新出題，連續天數不歸零", () => {
		writeRecord({ last: { number: 16, choices: [99, 99, 99, 99, 99] }, streak: 3, bestStreak: 7 });
		// 是非題只有索引 0 與 1；它前面的題目都選對，只有這一題對不上
		const trueFalseIndex = QUESTIONS.findIndex((question) => question.type === "true-false");
		expect(trueFalseIndex).toBeGreaterThanOrEqual(0);
		const choices = [...CORRECT_CHOICES.slice(0, trueFalseIndex), 2];
		localStorage.setItem(PROGRESS_KEY, JSON.stringify({ number: 16, choices }));
		render(<DailyChallenge questionBank={QUESTION_BANK} />);

		expect(screen.getByText("第 1 題，共 5 題")).toBeTruthy();
		expect(screen.getByText("連續 2 天")).toBeTruthy();
		answer(CORRECT_CHOICES);

		expect(readRecord()).toEqual({ last: { number: 16, choices: CORRECT_CHOICES }, streak: 3, bestStreak: 7 });
	});

	it("完成後清除當天的進度，不動較新的進度", () => {
		const first = render(<DailyChallenge questionBank={QUESTION_BANK} />);
		answer(CORRECT_CHOICES.slice(0, 4));
		expect(localStorage.getItem(PROGRESS_KEY)).not.toBeNull();
		pickOption(CORRECT_CHOICES[4]);

		// 留著的話，題庫變動而撤回當天結果時，前 4 題會被當成有效進度
		expect(localStorage.getItem(PROGRESS_KEY)).toBeNull();

		first.unmount();
		localStorage.clear();
		render(<DailyChallenge questionBank={QUESTION_BANK} />);
		answer(CORRECT_CHOICES.slice(0, 4));
		const newer = JSON.stringify({ number: 17, choices: [0] });
		localStorage.setItem(PROGRESS_KEY, newer);
		pickOption(CORRECT_CHOICES[4]);

		expect(localStorage.getItem(PROGRESS_KEY)).toBe(newer);
	});

	it("作答中跨過午夜仍記為開始時的那一天", () => {
		setTime("2027-01-05T23:59:00+08:00");
		render(<DailyChallenge questionBank={QUESTION_BANK} />);
		answer(CORRECT_CHOICES.slice(0, 4));

		setTime("2027-01-06T00:01:00+08:00");
		answer(CORRECT_CHOICES.slice(4), 4);

		expect(readRecord()?.last).toEqual({ number: 16, choices: CORRECT_CHOICES });
	});

	it("跨過午夜後結果頁不宣稱今天已完成，重新載入即為新題目", () => {
		setTime("2027-01-05T23:58:00+08:00");
		const { unmount } = render(<DailyChallenge questionBank={QUESTION_BANK} />);
		answer(CORRECT_CHOICES.slice(0, 4));
		setTime("2027-01-06T00:01:00+08:00");
		answer(CORRECT_CHOICES.slice(4), 4);
		seeResults();

		// 寫死完整內容：此時 #17 已開放，說明只能針對 #16，且要告訴使用者怎麼換題
		expect(
			screen.getByText("#16 完成了。台北時間每天午夜換新題目，換題後重新整理頁面就能作答。"),
		).toBeTruthy();
		expect(document.body.textContent).not.toContain("今天");

		unmount();
		render(<DailyChallenge questionBank={QUESTION_BANK} />);
		expect(screen.getByText("每日挑戰 #17")).toBeTruthy();
		expect(screen.getByText("第 1 題，共 5 題")).toBeTruthy();
		expect(screen.getByText("連續 1 天")).toBeTruthy();
	});

	it("另一個分頁已完成較新的挑戰時不覆蓋紀錄", () => {
		render(<DailyChallenge questionBank={QUESTION_BANK} />);
		answer(CORRECT_CHOICES.slice(0, 4));

		setTime("2027-01-06T10:00:00+08:00");
		const newer: DailyRecord = { last: { number: 17, choices: [0, 0, 0, 0, 0] }, streak: 5, bestStreak: 5 };
		writeRecord(newer);
		answer(CORRECT_CHOICES.slice(4), 4);
		expect(readRecord()).toEqual(newer);

		seeResults();
		expectScore(5);
		expect(screen.getByText("連續 5 天，最佳 5 天")).toBeTruthy();
		expect(screen.getByText((content) => content.includes("■■■■■")).textContent).toContain("#16");
	});

	it("無法保存時仍可完成作答並看到成績", () => {
		const getItem = vi.spyOn(localStorage, "getItem").mockImplementation(() => {
			throw new Error("storage disabled");
		});
		const setItem = vi.spyOn(localStorage, "setItem").mockImplementation(() => {
			throw new Error("storage disabled");
		});
		// happy-dom 的 localStorage 不理會 restoreAllMocks，要逐一 mockRestore，否則會影響後面的測試
		onTestFinished(() => {
			getItem.mockRestore();
			setItem.mockRestore();
		});
		render(<DailyChallenge questionBank={QUESTION_BANK} />);

		answer(CORRECT_CHOICES);
		seeResults();

		expect(getItem).toHaveBeenCalled();
		// 每選一題各嘗試保存一次
		expect(setItem).toHaveBeenCalledTimes(5);
		expectScore(5);
		expect(screen.getByRole("button", { name: zh.daily.share })).toBeTruthy();
	});

	it("開始前顯示挑戰編號與目前連續天數", () => {
		const cases = [
			{ lastNumber: 15, streakText: "連續 3 天" },
			{ lastNumber: 13, streakText: null },
		];
		for (const { lastNumber, streakText } of cases) {
			writeRecord({ last: { number: lastNumber, choices: [0, 0, 0, 0, 0] }, streak: 3, bestStreak: 3 });
			const { unmount } = render(<DailyChallenge questionBank={QUESTION_BANK} />);

			expect(screen.getByText("每日挑戰 #16")).toBeTruthy();
			expect(screen.getByText("第 1 題，共 5 題")).toBeTruthy();
			expect(currentHeading().textContent).toBe(QUESTIONS[0].text);
			expect(screen.queryByText(/^連續/)?.textContent ?? null).toBe(streakText);
			unmount();
		}
	});
});
