import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { createTranslator } from "next-intl";

import zh from "@/messages/zh-TW.json";
import { isBrowserNoise } from "../helpers/browser-noise";
import { answerCurrentQuestion } from "../helpers/score-call";

// 報分練習：從測驗頁進入，三題練習題後計分，答錯三題結束。題目為隨機產生，正解由畫面上的報分推算。
// 文案一律取自 zh-TW.json；等待一律用 web-first 斷言，不使用 waitForTimeout。

const COPIED_TEXT_KEY = "__copiedText";
const PRACTICE_COUNT = 3;
const SCORED_ANSWERS = [true, false, true, false, false];

// 缺 key 或 ICU 參數時 createTranslator 預設回傳 key 路徑，頁面端斷言會空洞通過，所以遇錯一律拋出
const t = createTranslator({
	locale: "zh-TW",
	messages: zh,
	namespace: "quiz.scoreCall",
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

test.describe("報分練習", () => {
	test("從測驗頁進入報分練習，答錯三題後看成績、分享並再玩一輪", async ({ page }) => {
		// 八題作答加上重新整理，在較慢的瀏覽器上可能超過預設逾時
		test.slow();
		const { consoleErrors, pageErrors, hydrationErrors } = setupConsoleMonitor(page);
		const main = page.locator("main");
		const nextButton = main.getByRole("button", { name: zh.quiz.nextQuestion, exact: true });

		await stubShare(page);
		await page.goto("/quiz");
		await main.getByRole("link", { name: zh.quiz.scoreCall.entryLink, exact: true }).click();
		await expect(page).toHaveURL(/\/quiz\/score-call$/);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(zh.quiz.scoreCall.heading);

		for (let current = 1; current <= PRACTICE_COUNT; current++) {
			await expect(main.getByText(t("practice", { current, total: PRACTICE_COUNT }), { exact: true })).toBeVisible();
			await answerCurrentQuestion(page, true, zh.quiz.scoreCall.rallyWon);
			await expect(main.getByRole("status")).toContainText(zh.quiz.correctFeedback);
			await nextButton.click();
		}

		let correct = 0;
		let left = 3;
		for (const isCorrect of SCORED_ANSWERS) {
			await expect(main.getByText(t("status", { correct, left }), { exact: true })).toBeVisible();
			await answerCurrentQuestion(page, isCorrect, zh.quiz.scoreCall.rallyWon);
			if (isCorrect) correct += 1;
			else left -= 1;
			if (left > 0) await nextButton.click();
		}
		await main.getByRole("button", { name: zh.quiz.seeResults, exact: true }).click();

		await expect(main.getByRole("heading", { level: 2 })).toHaveText(t("resultHeading", { count: 2 }));
		await expect(main.getByText(zh.quiz.scoreCall.newBest, { exact: true })).toBeVisible();

		await main.getByRole("button", { name: zh.quiz.daily.share, exact: true }).click();
		await expect(main.getByRole("status").filter({ hasText: zh.quiz.daily.shareCopied })).toBeVisible();
		const copied = await page.evaluate(
			(key) => (window as unknown as Record<string, string | undefined>)[key] ?? "",
			COPIED_TEXT_KEY,
		);
		expect(copied).toBe(`${t("shareText", { count: 2 })}\n${new URL(page.url()).origin}/quiz/score-call`);

		const scoredStart = main.getByText(t("status", { correct: 0, left: 3 }), { exact: true });
		await main.getByRole("button", { name: zh.quiz.result.retry, exact: true }).click();
		await expect(scoredStart).toBeVisible();
		// 已有最佳紀錄，重新整理後仍直接從計分題開始
		await page.reload();
		await expect(scoredStart).toBeVisible();

		expect(hydrationErrors, `Hydration mismatch: ${hydrationErrors.join(", ")}`).toHaveLength(0);
		expect(consoleErrors, `Console errors: ${consoleErrors.join(", ")}`).toHaveLength(0);
		expect(pageErrors, `非 hydration 的 Page errors: ${pageErrors.join(", ")}`).toHaveLength(0);
	});
});
