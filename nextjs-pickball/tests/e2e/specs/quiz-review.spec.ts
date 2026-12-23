import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { createTranslator } from "next-intl";

import { QUESTION_BANK } from "@/data/quiz/questions";
import type { Question } from "@/data/quiz/questions";
import zh from "@/messages/zh-TW.json";
import { isBrowserNoise } from "../helpers/browser-noise";

// 結果頁的錯題回顧、「看規則」連結與「只重考錯題」。
// 既有的 quiz.spec.ts 每題點第一個選項（對錯隨機），無法斷言「恰 2 項錯題」，
// 所以這裡以題目文字對照題庫作答，讓每一輪的錯題完全可預期。
// 文案一律取自 zh-TW.json；帶參數的題號以 createTranslator 渲染。
// 等待一律用 web-first 斷言或 expect.poll，不使用 waitForTimeout。

const QUESTION_COUNT = 10;
const MISSED_COUNT = 2;
// 新分頁第一次載入指南首頁時 dev server 可能要編譯，給比預設更長的等待
const GUIDE_LOAD_TIMEOUT = 30_000;

// 缺 key 或 ICU 參數時 createTranslator 預設回傳 key 路徑，頁面端斷言會空洞通過，所以遇錯一律拋出
const tQuiz = createTranslator({
	locale: "zh-TW",
	messages: zh,
	namespace: "quiz",
	onError: (error) => {
		throw error;
	},
});

// 連結的可及名稱含 sr-only 片段；直接以 textContent 比對，避開瀏覽器在行內與絕對定位元素間補空白的差異
const REVIEW_RULE_LINK_TEXT = zh.quiz.result.reviewRuleLink.replace(/<\/?srOnly>/g, "");

interface AnswerRecord {
	question: Question;
	chosenText: string;
	correctText: string;
}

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

/** 以題幹在題庫找題；找不到或找到多筆就丟錯，避免作答對到別題而靜默通過。 */
function findQuestion(text: string): Question {
	const matches = QUESTION_BANK.filter((question) => question.text === text);
	if (matches.length !== 1) {
		throw new Error(`QUESTION_LOOKUP matches=${matches.length} text=${text}`);
	}
	return matches[0];
}

/** 正解與（刻意選錯時的）錯誤選項文字，是非題的選項文字取自翻譯檔。 */
function resolveOptionTexts(question: Question): { correctText: string; wrongText: string } {
	if (question.type === "true-false") {
		const correctText = question.correct ? zh.quiz.trueOption : zh.quiz.falseOption;
		const wrongText = question.correct ? zh.quiz.falseOption : zh.quiz.trueOption;
		return { correctText, wrongText };
	}
	const correctText = question.options[question.correctIndex];
	const wrongText = question.options.find((_, index) => index !== question.correctIndex);
	if (wrongText === undefined) {
		throw new Error(`NO_WRONG_OPTION id=${question.id}`);
	}
	return { correctText, wrongText };
}

/** 作答當前這一題（依畫面上的題幹對照題庫），等解說出現後前進到下一題或結果頁。 */
async function answerCurrentQuestion(
	page: Page,
	options: { number: number; total: number; pickWrong: boolean },
): Promise<AnswerRecord> {
	const { number, total, pickWrong } = options;
	await expect(page.getByText(tQuiz("progress", { current: number, total }), { exact: true })).toBeVisible();

	const heading = page.getByRole("heading", { level: 2 });
	await expect(heading).toHaveCount(1);
	const text = ((await heading.textContent()) ?? "").trim();
	const question = findQuestion(text);

	const { correctText, wrongText } = resolveOptionTexts(question);
	const chosenText = pickWrong ? wrongText : correctText;
	await page.locator("h2 + div").getByRole("button", { name: chosenText, exact: true }).click();

	// 標籤值為「解說：」，只在作答揭曉後出現
	await expect(page.getByText(zh.quiz.explanationLabel.trim(), { exact: true })).toBeVisible();
	const nextName = number === total ? zh.quiz.seeResults : zh.quiz.nextQuestion;
	await page.getByRole("button", { name: nextName, exact: true }).click();

	return { question, chosenText, correctText };
}

/** 結果頁錯題回顧的每一項（標題之後的有序清單）。 */
function reviewItemsOf(page: Page): { heading: Locator; items: Locator } {
	const heading = page.getByRole("heading", { level: 2, name: zh.quiz.result.reviewHeading, exact: true });
	const items = heading.locator("xpath=following-sibling::ol[1]").getByRole("listitem");
	return { heading, items };
}

/** 標題左側中線的點沒有被 fixed 的 navbar 或目錄列蓋住：取點只依賴元素外框，不依賴文字寬度。 */
async function isHeadingUncovered(heading: Locator): Promise<boolean> {
	return heading.evaluate((element) => {
		const rect = element.getBoundingClientRect();
		const hit = document.elementFromPoint(rect.left + 8, rect.top + rect.height / 2);
		return hit !== null && element.contains(hit);
	});
}

test.describe("/quiz 結果頁的錯題回顧與只重考錯題", () => {
	test("結果頁列出答錯的題目，看規則另開分頁並捲到指南對應段落", async ({ page, context }) => {
		// 一整輪作答加上另開的指南分頁，在較慢的瀏覽器上可能超過預設逾時
		test.slow();
		const { consoleErrors, pageErrors, hydrationErrors } = setupConsoleMonitor(page);
		const guidePageErrors: string[] = [];
		context.on("page", (opened) => {
			opened.on("pageerror", (error) => guidePageErrors.push(error.message));
		});

		await page.goto("/quiz");

		const missed: AnswerRecord[] = [];
		for (let number = 1; number <= QUESTION_COUNT; number++) {
			const pickWrong = number <= MISSED_COUNT;
			const record = await answerCurrentQuestion(page, { number, total: QUESTION_COUNT, pickWrong });
			if (pickWrong) missed.push(record);
		}

		await expect(page.getByText(`/ ${QUESTION_COUNT}`, { exact: true })).toBeVisible();
		const { heading: reviewHeading, items: reviewItems } = reviewItemsOf(page);
		await expect(reviewHeading).toBeVisible();
		await expect(reviewItems).toHaveCount(MISSED_COUNT);
		for (const [index, record] of missed.entries()) {
			const item = reviewItems.nth(index);
			await expect(item).toContainText(record.question.text);
			await expect(item).toContainText(`${zh.quiz.result.yourAnswerLabel}${record.chosenText}`);
			await expect(item).toContainText(`${zh.quiz.result.correctAnswerLabel}${record.correctText}`);
		}

		const anchor = missed[0].question.guideAnchor;
		const ruleLink = reviewItems.nth(0).getByRole("link");
		await expect(ruleLink).toHaveCount(1);
		await expect(ruleLink).toHaveText(REVIEW_RULE_LINK_TEXT);
		await expect(ruleLink).toHaveAttribute("href", `/#${anchor}`);
		await expect(ruleLink).toHaveAttribute("target", "_blank");

		const [guidePage] = await Promise.all([context.waitForEvent("page"), ruleLink.click()]);

		await expect(guidePage).toHaveURL(new RegExp(`/#${anchor}$`), { timeout: GUIDE_LOAD_TIMEOUT });
		const sectionHeading = guidePage.locator(`#${anchor}`).locator("h3").first();
		await expect(sectionHeading).toBeInViewport({ timeout: GUIDE_LOAD_TIMEOUT });
		await expect.poll(() => isHeadingUncovered(sectionHeading), { timeout: GUIDE_LOAD_TIMEOUT }).toBe(true);

		// 結果頁留在原分頁，錯題回顧仍可見
		await expect(page).toHaveURL(/\/quiz$/);
		await expect(reviewHeading).toBeVisible();
		await expect(reviewItems).toHaveCount(MISSED_COUNT);

		expect(hydrationErrors).toHaveLength(0);
		expect(consoleErrors).toHaveLength(0);
		expect(pageErrors).toHaveLength(0);
		expect(guidePageErrors).toHaveLength(0);
	});

	test("只重考錯題只作答本輪答錯的題目，全部答對後不再顯示錯題回顧", async ({ page }) => {
		// 四輪作答（10＋2＋2＋1 題）加上換輪，在較慢的瀏覽器上可能超過預設逾時
		test.slow();
		const { consoleErrors, pageErrors, hydrationErrors } = setupConsoleMonitor(page);

		const retryWrongButton = page.getByRole("button", { name: zh.quiz.result.retryWrong, exact: true });
		const { heading: reviewHeading, items: reviewItems } = reviewItemsOf(page);

		await page.goto("/quiz");

		// 第一輪：第 1、2 題選錯，其餘選正解
		const missed: AnswerRecord[] = [];
		for (let number = 1; number <= QUESTION_COUNT; number++) {
			const pickWrong = number <= MISSED_COUNT;
			const record = await answerCurrentQuestion(page, { number, total: QUESTION_COUNT, pickWrong });
			if (pickWrong) missed.push(record);
		}
		await expect(page.getByText(`/ ${QUESTION_COUNT}`, { exact: true })).toBeVisible();
		await expect(reviewItems).toHaveCount(MISSED_COUNT);

		// 第一次重考：題目依原作答順序，第 1 題再選錯、第 2 題選正解
		await retryWrongButton.click();
		const firstRetry: AnswerRecord[] = [];
		for (let number = 1; number <= MISSED_COUNT; number++) {
			const record = await answerCurrentQuestion(page, {
				number,
				total: MISSED_COUNT,
				pickWrong: number === 1,
			});
			firstRetry.push(record);
		}
		expect(firstRetry.map((record) => record.question.id)).toEqual(missed.map((record) => record.question.id));

		await expect(page.getByText(`/ ${MISSED_COUNT}`, { exact: true })).toBeVisible();
		await expect(reviewHeading).toBeVisible();
		await expect(reviewItems).toHaveCount(1);
		await expect(reviewItems.nth(0)).toContainText(firstRetry[0].question.text);
		await expect(retryWrongButton).toBeVisible();

		// 第二次重考：只剩再次答錯的那一題，選正解後全部答對
		await retryWrongButton.click();
		const secondRetry = await answerCurrentQuestion(page, { number: 1, total: 1, pickWrong: false });
		expect(secondRetry.question.id).toBe(firstRetry[0].question.id);

		await expect(page.getByText("/ 1", { exact: true })).toBeVisible();
		await expect(reviewHeading).toHaveCount(0);
		await expect(retryWrongButton).toHaveCount(0);

		// 「再試一次」仍從題庫重新抽 10 題
		await page.getByRole("button", { name: zh.quiz.result.retry, exact: true }).click();
		await expect(page.getByText(tQuiz("progress", { current: 1, total: QUESTION_COUNT }), { exact: true })).toBeVisible();

		expect(hydrationErrors).toHaveLength(0);
		expect(consoleErrors).toHaveLength(0);
		expect(pageErrors).toHaveLength(0);
	});
});
