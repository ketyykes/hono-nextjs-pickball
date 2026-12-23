import { expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { createTranslator } from "next-intl";

import { htmlLangOf } from "@/i18n/html-lang";
import type { Locale } from "@/i18n/routing";
import type zhTW from "@/messages/zh-TW.json";

// 「下一步」入口的導向判定與測驗作答，中英兩個語系的 E2E 共用。
// 文案由呼叫端傳入該語系的翻譯檔；連結以精確名稱定位，避免與導覽列的同類連結混淆。
// 目的頁各以一個只在該頁出現的內容判定已載入，不只看網址。

const QUESTION_COUNT = 10;
// 目的頁第一次開啟時 dev server 要先編譯，網址會晚於預設的 5 秒才改變
const NAVIGATION_TIMEOUT = 15_000;

/** 不含語系前綴的目的頁路徑。 */
export type NextStepDestination = "/quiz" | "/scoreboard" | "/matchmaker";

interface NextStepSite {
	locale: Locale;
	messages: typeof zhTW;
	/** 網址的語系前綴；預設語系為空字串 */
	pathPrefix: "" | "/en";
}

export interface NextStepFlow {
	/** 點擊名稱完全相符的連結，確認抵達該語系的目的頁。 */
	followLink: (page: Page, name: string, destination: NextStepDestination) => Promise<void>;
	/** 每題點第一個選項（選項區緊接在題目 h2 之後），直到進入結果頁。 */
	answerAllQuestions: (page: Page) => Promise<void>;
}

export function createNextStepFlow({ locale, messages, pathPrefix }: NextStepSite): NextStepFlow {
	// 缺 key 或 ICU 參數時 createTranslator 預設回傳 key 路徑，所以遇錯一律拋出
	const tQuiz = createTranslator({
		locale,
		messages,
		namespace: "quiz",
		onError: (error) => {
			throw error;
		},
	});

	function questionProgress(page: Page, current: number): Locator {
		return page.getByText(tQuiz("progress", { current, total: QUESTION_COUNT }), { exact: true });
	}

	function destinationContent(page: Page, destination: NextStepDestination): Locator {
		switch (destination) {
			case "/quiz":
				return questionProgress(page, 1);
			case "/scoreboard":
				return page.getByText(messages.scoreboard.teams.us, { exact: true });
			case "/matchmaker":
				return page.getByRole("heading", { level: 1, name: messages.matchStage.page.title, exact: true });
		}
	}

	async function followLink(page: Page, name: string, destination: NextStepDestination): Promise<void> {
		const link = page.getByRole("link", { name, exact: true });
		await link.scrollIntoViewIfNeeded();
		await link.click();
		// 連同 search 與 hash 一起比對：看板網址的分享碼在 hash，不可以跟著帶走
		await expect
			.poll(
				() => {
					const { pathname, search, hash } = new URL(page.url());
					return { pathname, search, hash };
				},
				{ timeout: NAVIGATION_TIMEOUT },
			)
			.toEqual({ pathname: `${pathPrefix}${destination}`, search: "", hash: "" });
		await expect(destinationContent(page, destination)).toBeVisible({ timeout: NAVIGATION_TIMEOUT });
		await expect(page.locator("html")).toHaveAttribute("lang", htmlLangOf(locale));
	}

	async function answerAllQuestions(page: Page): Promise<void> {
		for (let number = 1; number <= QUESTION_COUNT; number++) {
			await expect(questionProgress(page, number)).toBeVisible();
			await page.locator("h2 + div").getByRole("button").first().click();
			const nextName = number === QUESTION_COUNT ? messages.quiz.seeResults : messages.quiz.nextQuestion;
			await page.getByRole("button", { name: nextName, exact: true }).click();
		}
	}

	return { followLink, answerAllQuestions };
}
