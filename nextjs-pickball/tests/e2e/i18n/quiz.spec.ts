import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import { QUESTION_BANK } from "@/data/quiz/questions";
import type { Question } from "@/data/quiz/questions";
import { QUESTION_BANK_EN } from "@/data/quiz/questions.en";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";

// 英文測驗頁的介面、題庫序列化與 namespace 範圍。
// QuizShell 以 dynamic({ ssr: false }) 載入，作答前先等「Question 1 of 10」可見，才算 hydration 完成。
// 測驗頁沒有 main landmark，CJK 檢查改掃 body 內 header 以外的內容：
// 排除 navbar，避免日後 navbar 加入以其他語言書寫的項目時誤判。

const QUESTION_COUNT = 10;
const NAVIGATION_BUTTON = /Next question|See results|Try again/;

/** 收集 console error、page error 與 hydration 錯誤，寫法比照 specs/quiz.spec.ts。 */
function setupConsoleMonitor(page: Page) {
	const consoleErrors: string[] = [];
	const pageErrors: string[] = [];
	const hydrationErrors: string[] = [];

	page.on("console", (msg) => {
		if (msg.type() === "error") {
			const text = msg.text();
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

/** 點當前題的第一個選項（選項區在題目 h2 之後的容器內），並等解說出現。 */
async function answerFirstOption(page: Page, questionNumber: number): Promise<void> {
	await expect(page.getByText(`Question ${questionNumber} of ${QUESTION_COUNT}`, { exact: true })).toBeVisible();
	const optionButtons = page.locator("h2 + div button").filter({ hasNotText: NAVIGATION_BUTTON });
	await optionButtons.first().click();
	// 標籤值結尾帶空白，Playwright 比對前會正規化空白，所以取 trim 後的值
	await expect(page.getByText(en.quiz.explanationLabel.trim(), { exact: true })).toBeVisible();
}

/** 第一個 text 不含引號、反斜線、角括號與 & 的題目文字，避開 RSC payload 的跳脫。 */
function pickHtmlSample(bank: readonly Question[]): string {
	const unsafe = /["'\\<>&]/;
	const sample = bank.find((question) => !unsafe.test(question.text));
	if (!sample) {
		throw new Error("題庫中找不到不含跳脫字元的題目文字");
	}
	return sample.text;
}

test.describe("英文測驗頁", () => {
	test("英文測驗頁完整作答流程皆為英文且回到指南導向 /en", async ({ page }) => {
		const { consoleErrors, pageErrors, hydrationErrors } = setupConsoleMonitor(page);

		await page.goto("/en/quiz");
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.quiz.heading);
		await expect(page.getByText(`Question 1 of ${QUESTION_COUNT}`, { exact: true })).toBeVisible();

		for (let questionNumber = 1; questionNumber <= QUESTION_COUNT; questionNumber++) {
			await answerFirstOption(page, questionNumber);
			expect(await readBodyTextWithoutHeader(page), `第 ${questionNumber} 題作答中不應有中日韓字元`).not.toMatch(
				CJK_PATTERN,
			);
			await page.getByRole("button", { name: /Next question|See results/ }).click();
		}

		await expect(page.getByText(`/ ${QUESTION_COUNT}`, { exact: true })).toBeVisible();
		await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
		expect(await readBodyTextWithoutHeader(page), "結果頁不應有中日韓字元").not.toMatch(CJK_PATTERN);
		await expect(page.getByRole("link", { name: "Back to the guide" })).toHaveAttribute("href", "/en");

		expect(hydrationErrors, `Hydration mismatch: ${hydrationErrors.join(", ")}`).toHaveLength(0);
		expect(consoleErrors, `Console errors: ${consoleErrors.join(", ")}`).toHaveLength(0);
		expect(pageErrors, `非 hydration 的 Page errors: ${pageErrors.join(", ")}`).toHaveLength(0);
	});

	test("英文測驗頁 HTML 只帶英文題庫，中文測驗頁只帶中文題庫", async ({ request }) => {
		const englishSample = pickHtmlSample(QUESTION_BANK_EN);
		const chineseSample = pickHtmlSample(QUESTION_BANK);

		const englishPage = await request.get("/en/quiz");
		expect(englishPage.status()).toBe(200);
		const englishHtml = await englishPage.text();
		expect(englishHtml, "/en/quiz 應含英文題庫").toContain(englishSample);
		expect(englishHtml, "/en/quiz 不應含中文題庫").not.toContain(chineseSample);

		const chinesePage = await request.get("/quiz");
		expect(chinesePage.status()).toBe(200);
		const chineseHtml = await chinesePage.text();
		expect(chineseHtml, "/quiz 應含中文題庫").toContain(chineseSample);
		expect(chineseHtml, "/quiz 不應含英文題庫").not.toContain(englishSample);
	});

	test("測驗翻譯只序列化進測驗頁", async ({ request }) => {
		const home = await request.get("/en");
		expect(home.status()).toBe(200);
		expect(await home.text(), "/en 不應含測驗翻譯").not.toContain(en.quiz.result.encouragementHigh);

		const quiz = await request.get("/en/quiz");
		expect(quiz.status()).toBe(200);
		expect(await quiz.text(), "/en/quiz 應含測驗翻譯").toContain(en.quiz.result.encouragementHigh);
	});
});

test.describe("英文測驗頁（手機寬度）", () => {
	test.use({ viewport: { width: 375, height: 667 } });

	test("英文測驗頁在手機寬度不出現水平捲動", async ({ page }) => {
		const hasHorizontalScroll = () =>
			page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

		await page.goto("/en/quiz");
		await answerFirstOption(page, 1);
		// 按鈕在 hydration 之後才出現，等它可見再量，量到的才是完整版面
		await expect(page.getByRole("button", { name: /Next question|See results/ })).toBeVisible();
		expect(await hasHorizontalScroll(), "作答第一題後不應出現水平捲動").toBe(false);
		await page.getByRole("button", { name: /Next question|See results/ }).click();

		for (let questionNumber = 2; questionNumber <= QUESTION_COUNT; questionNumber++) {
			await answerFirstOption(page, questionNumber);
			await page.getByRole("button", { name: /Next question|See results/ }).click();
		}

		await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
		expect(await hasHorizontalScroll(), "結果頁不應出現水平捲動").toBe(false);
	});
});
