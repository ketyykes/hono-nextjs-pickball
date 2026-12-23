import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { isBrowserNoise } from "../helpers/browser-noise";
import { answerCurrentQuestion, scoreOptions } from "../helpers/score-call";

// 英文報分練習：題目、回饋與成績皆為英文，手機寬度不水平捲動，按鈕夠大且作答後看得到「下一題」。

// 前三題為不計分的練習題，之後對兩題、錯三題
const ANSWERS = [true, true, true, true, false, true, false, false];
const MIN_TARGET_HEIGHT = 44;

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

async function expectTouchHeight(target: Locator, label: string): Promise<void> {
	const box = await target.boundingBox();
	expect(box?.height ?? 0, `${label} 的高度`).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
}

test.describe("英文報分練習（手機寬度）", () => {
	test.use({ viewport: { width: 375, height: 667 } });

	test("英文報分練習在手機寬度不溢出且全程為英文", async ({ page }) => {
		const { consoleErrors, pageErrors, hydrationErrors } = setupConsoleMonitor(page);
		const main = page.locator("main");
		await page.goto("/en/quiz/score-call");
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.quiz.scoreCall.heading);

		for (const [index, isCorrect] of ANSWERS.entries()) {
			const label = `第 ${index + 1} 題`;
			await answerCurrentQuestion(page, isCorrect, en.quiz.scoreCall.rallyWon);
			await expectTouchHeight(scoreOptions(page).first(), `${label}的選項`);

			const nextName = index === ANSWERS.length - 1 ? en.quiz.seeResults : en.quiz.nextQuestion;
			const next = main.getByRole("button", { name: nextName, exact: true });
			await expect(next, `${label}作答後看得到下一步`).toBeInViewport({ ratio: 1 });
			await expectTouchHeight(next, `${label}的下一步`);
			expect(await readBodyTextWithoutHeader(page), `${label}不應有中日韓字元`).not.toMatch(CJK_PATTERN);
			expect(await hasHorizontalScroll(page), `${label}不應出現水平捲動`).toBe(false);
			await next.click();
		}

		await expect(main.getByRole("heading", { level: 2 })).toHaveText("2 correct calls this round");
		await expectTouchHeight(main.getByRole("button", { name: en.quiz.result.retry, exact: true }), "再試一次");
		expect(await readBodyTextWithoutHeader(page), "成績不應有中日韓字元").not.toMatch(CJK_PATTERN);
		expect(await hasHorizontalScroll(page), "成績不應出現水平捲動").toBe(false);

		expect(hydrationErrors, `Hydration mismatch: ${hydrationErrors.join(", ")}`).toHaveLength(0);
		expect(consoleErrors, `Console errors: ${consoleErrors.join(", ")}`).toHaveLength(0);
		expect(pageErrors, `非 hydration 的 Page errors: ${pageErrors.join(", ")}`).toHaveLength(0);
	});
});
