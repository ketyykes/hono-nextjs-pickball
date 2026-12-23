import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { createTranslator } from "next-intl";

import { QUESTION_BANK } from "@/data/quiz/questions";
import type { ShuffledQuestion } from "@/data/quiz/questions";
import { getDailyQuestions } from "@/lib/quiz/daily/challenge";
import zh from "@/messages/zh-TW.json";
import { isBrowserNoise } from "../helpers/browser-noise";

// 每日挑戰：固定題組、只作答一次、隔天換題並累積連續天數。
// 以 page.clock.setFixedTime 固定日期（只固定 Date，計時器照常執行），期望題目由同一支 getDailyQuestions 取得。
// 文案一律取自 zh-TW.json；等待一律用 web-first 斷言，不使用 waitForTimeout。

const FIRST_DAY = new Date("2027-01-05T10:00:00+08:00");
const SECOND_DAY = new Date("2027-01-06T10:00:00+08:00");
const FIRST_CHALLENGE = 16;
const QUESTION_COUNT = 5;
// 第一天刻意選錯第 3 題（0 起算為 2）
const MISSED_INDEX = 2;
const COPIED_TEXT_KEY = "__copiedText";

// 缺 key 或 ICU 參數時 createTranslator 預設回傳 key 路徑，頁面端斷言會空洞通過，所以遇錯一律拋出
const tQuiz = createTranslator({
	locale: "zh-TW",
	messages: zh,
	namespace: "quiz",
	onError: (error) => {
		throw error;
	},
});

/** 收集 console error、page error 與 hydration 錯誤，寫法比照 i18n/quiz.spec.ts。 */
function setupConsoleMonitor(page: Page) {
	const consoleErrors: string[] = [];
	const pageErrors: string[] = [];
	const hydrationErrors: string[] = [];

	page.on("console", (msg) => {
		if (msg.type() === "error") {
			const text = msg.text();
			if (isBrowserNoise(text)) return;
			// 忽略 dev mode 常見 React 警告
			if (text.includes("Warning:") || text.includes("act(")) return;
			consoleErrors.push(text);
		}
	});

	page.on("pageerror", (error) => {
		const message = error.message;
		if (message.includes("Hydration failed") || message.includes("hydration")) {
			hydrationErrors.push(message.slice(0, 200));
		} else {
			pageErrors.push(message);
		}
	});

	return { consoleErrors, pageErrors, hydrationErrors };
}

/** 系統分享設為不支援，剪貼簿換成把內容存到 window 的替身：各瀏覽器讀剪貼簿的權限不一。 */
async function stubShare(page: Page): Promise<void> {
	await page.addInitScript((key: string) => {
		Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
		Object.defineProperty(navigator, "clipboard", {
			configurable: true,
			value: {
				writeText: async (text: string) => {
					(window as unknown as Record<string, string>)[key] = text;
				},
			},
		});
	}, COPIED_TEXT_KEY);
}

/** 由第 from 題（0 起算）依序作答並看結果；每題先以題幹確認是期望的題目，missedIndex 那一題選錯。 */
async function answerAll(
	page: Page,
	questions: readonly ShuffledQuestion[],
	{ missedIndex, from = 0, to = questions.length }: { missedIndex?: number; from?: number; to?: number } = {},
): Promise<void> {
	for (let index = from; index < to; index++) {
		const question = questions[index];
		const progress = tQuiz("progress", { current: index + 1, total: QUESTION_COUNT });
		await expect(page.getByText(progress, { exact: true })).toBeVisible();
		await expect(page.getByRole("heading", { level: 2 })).toHaveText(question.text);

		let choice = question.shuffledCorrectIndex;
		if (index === missedIndex) choice = question.shuffledCorrectIndex === 0 ? 1 : 0;
		await page.locator("h2 + div").getByRole("button").nth(choice).click();

		const nextName = index === questions.length - 1 ? zh.quiz.seeResults : zh.quiz.nextQuestion;
		await page.getByRole("button", { name: nextName, exact: true }).click();
	}
}

async function expectScore(page: Page, correct: number): Promise<void> {
	const name = tQuiz("result.scoreSummary", { correct, total: QUESTION_COUNT });
	await expect(page.getByRole("group", { name, exact: true })).toBeVisible();
}

test.describe("每日挑戰", () => {
	test("完成每日挑戰後重新整理仍顯示當天成績，隔天為新題目並累積連續天數", async ({ page }) => {
		// 兩天各作答一輪加上三次重新整理，在較慢的瀏覽器上可能超過預設逾時
		test.slow();
		const { consoleErrors, pageErrors, hydrationErrors } = setupConsoleMonitor(page);
		const firstQuestions = getDailyQuestions(QUESTION_BANK, FIRST_CHALLENGE);
		const reviewItems = page
			.getByRole("heading", { level: 2, name: zh.quiz.result.reviewHeading, exact: true })
			.locator("xpath=following-sibling::ol[1]")
			.getByRole("listitem");

		await stubShare(page);
		await page.clock.setFixedTime(FIRST_DAY);
		await page.goto("/quiz/daily");

		// 前 3 題（含選錯的那題）答完後重新整理，要從第 4 題接續
		await answerAll(page, firstQuestions, { missedIndex: MISSED_INDEX, to: 3 });
		await page.reload();
		await answerAll(page, firstQuestions, { from: 3 });
		await expectScore(page, 4);
		await expect(page.getByText(`/ ${QUESTION_COUNT}`, { exact: true })).toBeVisible();
		await expect(reviewItems).toHaveCount(1);
		await expect(page.getByRole("button", { name: zh.quiz.result.retry, exact: true })).toHaveCount(0);

		await page.getByRole("button", { name: zh.quiz.daily.share, exact: true }).click();
		await expect(page.getByRole("status").filter({ hasText: zh.quiz.daily.shareCopied })).toBeVisible();
		const copied = await page.evaluate(
			(key) => (window as unknown as Record<string, string | undefined>)[key] ?? "",
			COPIED_TEXT_KEY,
		);
		expect(copied).toContain(`#${FIRST_CHALLENGE}`);
		expect(copied).toContain("4/5");
		expect(copied).toContain("■■□■■");
		expect(copied).toContain("/quiz/daily");
		for (const question of firstQuestions) {
			expect(copied, "分享內容不可洩漏題目").not.toContain(question.text);
		}

		await page.reload();
		await expectScore(page, 4);
		await expect(reviewItems).toHaveCount(1);
		await expect(page.getByRole("progressbar")).toHaveCount(0);

		await page.clock.setFixedTime(SECOND_DAY);
		await page.reload();
		await expect(
			page.getByText(tQuiz("daily.number", { challenge: FIRST_CHALLENGE + 1 }), { exact: true }),
		).toBeVisible();
		await expect(page.getByText(tQuiz("daily.streak", { count: 1 }), { exact: true })).toBeVisible();
		await answerAll(page, getDailyQuestions(QUESTION_BANK, FIRST_CHALLENGE + 1));
		await expectScore(page, QUESTION_COUNT);
		await expect(
			page.getByText(tQuiz("daily.streakSummary", { current: 2, best: 2 }), { exact: true }),
		).toBeVisible();

		expect(hydrationErrors, `Hydration mismatch: ${hydrationErrors.join(", ")}`).toHaveLength(0);
		expect(consoleErrors, `Console errors: ${consoleErrors.join(", ")}`).toHaveLength(0);
		expect(pageErrors, `非 hydration 的 Page errors: ${pageErrors.join(", ")}`).toHaveLength(0);
	});
});
