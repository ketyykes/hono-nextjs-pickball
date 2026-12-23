import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { createTranslator } from "next-intl";

import { QUESTION_BANK } from "@/data/quiz/questions";
import type { Question } from "@/data/quiz/questions";
import zh from "@/messages/zh-TW.json";
import { isBrowserNoise } from "../helpers/browser-noise";

// 只用鍵盤完成一輪測驗：焦點保留與移動、捲動後不被固定導覽列遮住。
// 焦點框與遮擋只能在真實瀏覽器判定，單元測試涵蓋不到。
// 短視窗讓按下一題時頁面必然已向下捲動。
test.use({ viewport: { width: 375, height: 480 } });

const QUESTION_COUNT = 10;
// 只有第 1 題刻意選錯，讓答對與答錯兩種作答結果都驗到
const WRONG_QUESTION_NUMBER = 1;

// 缺 key 或 ICU 參數時 createTranslator 預設回傳 key 路徑，頁面端斷言會空洞通過，所以遇錯一律拋出
const tQuiz = createTranslator({
	locale: "zh-TW",
	messages: zh,
	namespace: "quiz",
	onError: (error) => {
		throw error;
	},
});

/** 收集 console error、page error 與 hydration 錯誤，寫法比照 quiz-review.spec.ts。 */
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

/** 以題幹在題庫找題；找不到或找到多筆就丟錯，避免作答對到別題而靜默通過。 */
function findQuestion(text: string): Question {
	const matches = QUESTION_BANK.filter((question) => question.text === text);
	if (matches.length !== 1) {
		throw new Error(`QUESTION_LOOKUP matches=${matches.length} text=${text}`);
	}
	return matches[0];
}

/** 要選的選項文字：正解，或刻意選錯時的任一錯誤選項。 */
function resolveChosenText(question: Question, pickWrong: boolean): string {
	if (question.type === "true-false") {
		const chooseTrue = question.correct !== pickWrong;
		return chooseTrue ? zh.quiz.trueOption : zh.quiz.falseOption;
	}
	if (!pickWrong) return question.options[question.correctIndex];
	const wrongText = question.options.find((_, index) => index !== question.correctIndex);
	if (wrongText === undefined) {
		throw new Error(`NO_WRONG_OPTION id=${question.id}`);
	}
	return wrongText;
}

/** 元素左側中線的點沒有被 fixed 的導覽列蓋住：取點只依賴元素外框，不依賴文字寬度。 */
async function isUncovered(target: Locator): Promise<boolean> {
	return target.evaluate((element) => {
		const rect = element.getBoundingClientRect();
		const hit = document.elementFromPoint(rect.left + 8, rect.top + rect.height / 2);
		return hit !== null && element.contains(hit);
	});
}

async function expectVisibleInViewport(target: Locator): Promise<void> {
	await expect(target).toBeInViewport();
	await expect.poll(() => isUncovered(target)).toBe(true);
}

/** 以 Enter 啟動按鈕，不經滑鼠或觸控。 */
async function pressEnterOn(button: Locator): Promise<void> {
	await button.focus();
	await button.press("Enter");
}

function progressOf(page: Page, current: number): Locator {
	return page.getByText(tQuiz("progress", { current, total: QUESTION_COUNT }), { exact: true });
}

/** 以鍵盤作答當前這一題。已揭曉的選項是 aria-disabled，不可用 click()（Playwright 會等到 enabled）。 */
async function answerWithKeyboard(page: Page, number: number): Promise<void> {
	await expect(progressOf(page, number)).toBeVisible();

	const heading = page.getByRole("heading", { level: 2 });
	await expect(heading).toHaveCount(1);
	const question = findQuestion(((await heading.textContent()) ?? "").trim());

	const pickWrong = number === WRONG_QUESTION_NUMBER;
	const chosenText = resolveChosenText(question, pickWrong);
	const options = page.locator("h2 + div").getByRole("button");
	// 揭曉後選項名稱會多出標示，所以先記下索引，之後以索引定位
	const optionTexts = await options.allTextContents();
	const chosenIndex = optionTexts.indexOf(chosenText);
	if (chosenIndex === -1) {
		throw new Error(`OPTION_NOT_FOUND id=${question.id} text=${chosenText}`);
	}
	const chosen = options.nth(chosenIndex);
	await pressEnterOn(chosen);

	await expect(chosen).toBeFocused();
	await expect(chosen).toHaveAttribute("aria-disabled", "true");
	const status = page.getByRole("main").getByRole("status");
	const feedback = pickWrong ? zh.quiz.incorrectFeedback : zh.quiz.correctFeedback;
	await expect(status.locator("p").first()).toHaveText(feedback);
}

/** 換題或重新開始後，焦點在題目標題，標題可見且未被遮住。 */
async function expectQuestionFocused(page: Page, number: number): Promise<void> {
	await expect(progressOf(page, number)).toBeVisible();
	const heading = page.getByRole("heading", { level: 2 });
	await expect(heading).toBeFocused();
	await expectVisibleInViewport(heading);
}

test("以鍵盤完成一輪測驗時焦點不遺失也不被導覽列遮住", async ({ page }) => {
	// 一整輪鍵盤作答，在較慢的瀏覽器上可能超過預設逾時
	test.slow();
	const { consoleErrors, pageErrors, hydrationErrors } = setupConsoleMonitor(page);

	await page.goto("/quiz");

	for (let number = 1; number <= QUESTION_COUNT; number++) {
		await answerWithKeyboard(page, number);
		if (number === QUESTION_COUNT) break;

		await pressEnterOn(page.getByRole("button", { name: zh.quiz.nextQuestion, exact: true }));
		await expectQuestionFocused(page, number + 1);
		await expectVisibleInViewport(progressOf(page, number + 1));
	}

	await pressEnterOn(page.getByRole("button", { name: zh.quiz.seeResults, exact: true }));
	const scoreSummary = tQuiz("result.scoreSummary", { correct: QUESTION_COUNT - 1, total: QUESTION_COUNT });
	const score = page.getByRole("group", { name: scoreSummary, exact: true });
	await expect(score).toBeFocused();
	await expect(score).toBeInViewport();
	await expectVisibleInViewport(score.locator("p").first());
	await expect(
		page.getByRole("main").getByRole("link", { name: zh.quiz.result.backToGuide, exact: true }),
	).toHaveAttribute("href", "/");

	await pressEnterOn(page.getByRole("button", { name: zh.quiz.result.retry, exact: true }));
	await expectQuestionFocused(page, 1);

	expect(hydrationErrors).toHaveLength(0);
	expect(consoleErrors).toHaveLength(0);
	expect(pageErrors).toHaveLength(0);
});
