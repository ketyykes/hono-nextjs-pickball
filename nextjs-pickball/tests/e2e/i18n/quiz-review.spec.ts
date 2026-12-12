import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { createTranslator } from "next-intl";

import type { Question } from "@/data/quiz/questions";
import { QUESTION_BANK_EN } from "@/data/quiz/questions.en";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";

// 英文結果頁的錯題回顧與「看規則」連結。
// 以題目文字對照英文題庫作答，讓錯題可預期（既有的英文測驗 E2E 每題點第一個選項，對錯隨機）。
// 重考流程與語系無關，已在 specs/quiz-review.spec.ts 於五個瀏覽器驗過，這裡只驗英文文案與 /en 前綴。
// 文案一律取自 en.json；帶參數的題號以 createTranslator 渲染。不使用 waitForTimeout。

const QUESTION_COUNT = 10;
// 新分頁第一次載入英文指南首頁時 dev server 可能要編譯，給比預設更長的等待
const GUIDE_LOAD_TIMEOUT = 30_000;

// 缺 key 或 ICU 參數時 createTranslator 預設回傳 key 路徑，頁面端斷言會空洞通過，所以遇錯一律拋出
const tQuiz = createTranslator({
	locale: "en",
	messages: en,
	namespace: "quiz",
	onError: (error) => {
		throw error;
	},
});

// 連結的可及名稱含 sr-only 片段；直接以 textContent 比對，避開瀏覽器在行內與絕對定位元素間補空白的差異
const REVIEW_RULE_LINK_TEXT = en.quiz.result.reviewRuleLink.replace(/<\/?srOnly>/g, "");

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

/** 以題幹在英文題庫找題；找不到或找到多筆就丟錯，避免作答對到別題而靜默通過。 */
function findQuestion(text: string): Question {
	const matches = QUESTION_BANK_EN.filter((question) => question.text === text);
	if (matches.length !== 1) {
		throw new Error(`QUESTION_LOOKUP matches=${matches.length} text=${text}`);
	}
	return matches[0];
}

/** 正解與（刻意選錯時的）錯誤選項文字，是非題的選項文字取自翻譯檔。 */
function resolveOptionTexts(question: Question): { correctText: string; wrongText: string } {
	if (question.type === "true-false") {
		const correctText = question.correct ? en.quiz.trueOption : en.quiz.falseOption;
		const wrongText = question.correct ? en.quiz.falseOption : en.quiz.trueOption;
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

	// 標籤值結尾帶空白，Playwright 比對前會正規化空白，所以取 trim 後的值
	await expect(page.getByText(en.quiz.explanationLabel.trim(), { exact: true })).toBeVisible();
	const nextName = number === total ? en.quiz.seeResults : en.quiz.nextQuestion;
	await page.getByRole("button", { name: nextName, exact: true }).click();

	return { question, chosenText, correctText };
}

/** 標題左側中線的點沒有被 fixed 的 navbar 或目錄列蓋住：取點只依賴元素外框，不依賴文字寬度。 */
async function isHeadingUncovered(heading: Locator): Promise<boolean> {
	return heading.evaluate((element) => {
		const rect = element.getBoundingClientRect();
		const hit = document.elementFromPoint(rect.left + 8, rect.top + rect.height / 2);
		return hit !== null && element.contains(hit);
	});
}

test.describe("英文結果頁的錯題回顧", () => {
	test("英文結果頁的錯題回顧為英文且看規則連結導向英文指南段落", async ({ page, context }) => {
		// 一整輪作答加上另開的指南分頁，在較慢的環境上可能超過預設逾時
		test.slow();
		const { consoleErrors, pageErrors, hydrationErrors } = setupConsoleMonitor(page);
		const guidePageErrors: string[] = [];
		context.on("page", (opened) => {
			opened.on("pageerror", (error) => guidePageErrors.push(error.message));
		});

		await page.goto("/en/quiz");

		// 第 1 題選錯，其餘選正解
		let missed: AnswerRecord | null = null;
		for (let number = 1; number <= QUESTION_COUNT; number++) {
			const pickWrong = number === 1;
			const record = await answerCurrentQuestion(page, { number, total: QUESTION_COUNT, pickWrong });
			if (pickWrong) missed = record;
		}
		if (missed === null) {
			throw new Error("NO_MISSED_RECORD");
		}

		await expect(page.getByText(`/ ${QUESTION_COUNT}`, { exact: true })).toBeVisible();
		const reviewHeading = page.getByRole("heading", { level: 2, name: en.quiz.result.reviewHeading, exact: true });
		await expect(reviewHeading).toBeVisible();
		await expect(page.getByRole("button", { name: en.quiz.result.retryWrong, exact: true })).toBeVisible();
		expect(await readBodyTextWithoutHeader(page)).not.toMatch(CJK_PATTERN);

		const reviewItems = reviewHeading.locator("xpath=following-sibling::ol[1]").getByRole("listitem");
		await expect(reviewItems).toHaveCount(1);
		const item = reviewItems.nth(0);
		await expect(item).toContainText(missed.question.text);
		await expect(item).toContainText(`${en.quiz.result.yourAnswerLabel}${missed.chosenText}`);
		await expect(item).toContainText(`${en.quiz.result.correctAnswerLabel}${missed.correctText}`);

		// next-intl 的輸出可能是 /en#<錨點> 或 /en/#<錨點>
		const anchor = missed.question.guideAnchor;
		const ruleLink = item.getByRole("link");
		await expect(ruleLink).toHaveCount(1);
		await expect(ruleLink).toHaveText(REVIEW_RULE_LINK_TEXT);
		await expect(ruleLink).toHaveAttribute("href", new RegExp(`^/en/?#${anchor}$`));
		await expect(ruleLink).toHaveAttribute("target", "_blank");

		const [guidePage] = await Promise.all([context.waitForEvent("page"), ruleLink.click()]);

		await expect(guidePage).toHaveURL(new RegExp(`/en/?#${anchor}$`), { timeout: GUIDE_LOAD_TIMEOUT });
		await expect(guidePage.locator("html")).toHaveAttribute("lang", "en", { timeout: GUIDE_LOAD_TIMEOUT });
		const sectionHeading = guidePage.locator(`#${anchor}`).locator("h3").first();
		await expect(sectionHeading).toBeInViewport({ timeout: GUIDE_LOAD_TIMEOUT });
		await expect.poll(() => isHeadingUncovered(sectionHeading), { timeout: GUIDE_LOAD_TIMEOUT }).toBe(true);

		// 結果頁留在原分頁，錯題回顧仍可見
		await expect(page).toHaveURL(/\/en\/quiz$/);
		await expect(reviewHeading).toBeVisible();

		expect(hydrationErrors, `Hydration mismatch: ${hydrationErrors.join(", ")}`).toHaveLength(0);
		expect(consoleErrors, `Console errors: ${consoleErrors.join(", ")}`).toHaveLength(0);
		expect(pageErrors, `Page errors: ${pageErrors.join(", ")}`).toHaveLength(0);
		expect(guidePageErrors, `Guide page errors: ${guidePageErrors.join(", ")}`).toHaveLength(0);
	});
});
