import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import { QUESTION_BANK_EN } from "@/data/quiz/questions.en";
import { getDailyQuestions } from "@/lib/quiz/daily/challenge";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { isBrowserNoise } from "../helpers/browser-noise";

// 英文每日挑戰：題目取自英文題庫，作答中與結果頁皆為英文，手機寬度不水平捲動。
// 日期以 page.clock.setFixedTime 固定在挑戰編號 16 的那一天。

const CHALLENGE = 16;
const QUESTION_COUNT = 5;

/** 收集 console error、page error 與 hydration 錯誤，寫法比照 quiz.spec.ts。 */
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

/** 取 body 內 header 以外的文字：複製後移除 navbar 與不可見的 script、style、noscript。 */
async function readBodyTextWithoutHeader(page: Page): Promise<string> {
	return page.evaluate(() => {
		const clone = document.body.cloneNode(true) as HTMLElement;
		clone
			.querySelectorAll("header, [role='banner'], script, style, noscript")
			.forEach((element) => element.remove());
		return clone.textContent ?? "";
	});
}

async function hasHorizontalScroll(page: Page): Promise<boolean> {
	return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
}

test.describe("英文每日挑戰（手機寬度）", () => {
	test.use({ viewport: { width: 375, height: 667 } });

	test("英文每日挑戰的作答與結果皆為英文且手機寬度不溢出", async ({ page }) => {
		const { consoleErrors, pageErrors, hydrationErrors } = setupConsoleMonitor(page);
		const questions = getDailyQuestions(QUESTION_BANK_EN, CHALLENGE);

		await page.clock.setFixedTime(new Date("2027-01-05T10:00:00+08:00"));
		await page.goto("/en/quiz/daily");
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.quiz.daily.heading);

		for (const [index, question] of questions.entries()) {
			await expect(
				page.getByText(`Question ${index + 1} of ${QUESTION_COUNT}`, { exact: true }),
			).toBeVisible();
			await expect(page.getByRole("heading", { level: 2 })).toHaveText(question.text);
			await page.locator("h2 + div").getByRole("button").nth(question.shuffledCorrectIndex).click();

			// 按鈕在解說出現時一併渲染，等它可見再量，量到的才是揭曉後的版面
			const next = page.getByRole("button", { name: /Next question|See results/ });
			await expect(next).toBeVisible();
			expect(await readBodyTextWithoutHeader(page), `第 ${index + 1} 題不應有中日韓字元`).not.toMatch(
				CJK_PATTERN,
			);
			expect(await hasHorizontalScroll(page), `第 ${index + 1} 題不應出現水平捲動`).toBe(false);
			await next.click();
		}

		await expect(page.getByRole("button", { name: en.quiz.daily.share, exact: true })).toBeVisible();
		// 畫面上的分享內容與實際送出的相同，網址在最後
		await expect(page.getByText(/Pickleball Daily Challenge #16/)).toHaveText(/\/en\/quiz\/daily$/);
		expect(await readBodyTextWithoutHeader(page), "結果頁不應有中日韓字元").not.toMatch(CJK_PATTERN);
		expect(await hasHorizontalScroll(page), "結果頁不應出現水平捲動").toBe(false);

		expect(hydrationErrors, `Hydration mismatch: ${hydrationErrors.join(", ")}`).toHaveLength(0);
		expect(consoleErrors, `Console errors: ${consoleErrors.join(", ")}`).toHaveLength(0);
		expect(pageErrors, `非 hydration 的 Page errors: ${pageErrors.join(", ")}`).toHaveLength(0);
	});
});
