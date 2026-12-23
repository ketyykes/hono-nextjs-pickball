import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { createTranslator } from "next-intl";

import zh from "@/messages/zh-TW.json";

// 各頁讀完或看完之後的「下一步」入口：首頁結語、互動體驗結尾、測驗結果頁與失效的即時看板。
// 文案一律取自 zh-TW.json；連結以精確名稱定位，避免與導覽列的同類連結混淆。
// 目的頁各以一個只在該頁出現的內容判定已載入，不只看網址。

const QUESTION_COUNT = 10;
// 目的頁第一次開啟時 dev server 要先編譯，網址會晚於預設的 5 秒才改變
const NAVIGATION_TIMEOUT = 15_000;

// 缺 key 或 ICU 參數時 createTranslator 預設回傳 key 路徑，所以遇錯一律拋出
const tQuiz = createTranslator({
	locale: "zh-TW",
	messages: zh,
	namespace: "quiz",
	onError: (error) => {
		throw error;
	},
});

type Destination = "/quiz" | "/scoreboard" | "/matchmaker";

function questionProgress(page: Page, current: number): Locator {
	return page.getByText(tQuiz("progress", { current, total: QUESTION_COUNT }), { exact: true });
}

function destinationContent(page: Page, destination: Destination): Locator {
	switch (destination) {
		case "/quiz":
			return questionProgress(page, 1);
		case "/scoreboard":
			return page.getByText(zh.scoreboard.teams.us, { exact: true });
		case "/matchmaker":
			return page.getByRole("heading", { level: 1, name: zh.matchStage.page.title, exact: true });
	}
}

async function followLink(page: Page, name: string, destination: Destination): Promise<void> {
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
		.toEqual({ pathname: destination, search: "", hash: "" });
	await expect(destinationContent(page, destination)).toBeVisible({ timeout: NAVIGATION_TIMEOUT });
}

/** 每題點第一個選項（選項區緊接在題目 h2 之後），直到進入結果頁。 */
async function answerAllQuestions(page: Page): Promise<void> {
	for (let number = 1; number <= QUESTION_COUNT; number++) {
		await expect(questionProgress(page, number)).toBeVisible();
		await page.locator("h2 + div").getByRole("button").first().click();
		const nextName = number === QUESTION_COUNT ? zh.quiz.seeResults : zh.quiz.nextQuestion;
		await page.getByRole("button", { name: nextName, exact: true }).click();
	}
}

test.describe("下一步入口", () => {
	test("首頁結語的三個入口導向測驗、計分板與對戰分配", async ({ page }) => {
		const { quizLink, scoreboardLink, matchmakerLink } = zh.guide.conclusion;
		const entries: readonly [name: string, destination: Destination][] = [
			[quizLink, "/quiz"],
			[scoreboardLink, "/scoreboard"],
			[matchmakerLink, "/matchmaker"],
		];
		for (const [name, destination] of entries) {
			await page.goto("/");
			await followLink(page, name, destination);
		}
	});

	test("互動體驗結尾、測驗結果頁與失效看板的入口導向對應頁面", async ({ browser }) => {
		// 三段流程加上一整輪作答，在較慢的瀏覽器上可能超過預設逾時
		test.slow();
		// 減少動態時結尾場景直接停在終點，不必等進場動畫
		const context = await browser.newContext({ reducedMotion: "reduce" });
		try {
			const page = await context.newPage();

			await test.step("/tour -> /quiz", async () => {
				await page.goto("/tour");
				await page.locator('[data-stage-id="closing"]').scrollIntoViewIfNeeded();
				await followLink(page, zh.tour.quizLink, "/quiz");
			});

			await test.step("/quiz -> /scoreboard", async () => {
				await answerAllQuestions(page);
				await followLink(page, zh.quiz.result.openScoreboard, "/scoreboard");
			});

			await test.step("/live -> /matchmaker", async () => {
				await page.goto("/live");
				await expect(
					page.getByRole("heading", { level: 1, name: zh.liveBoard.unavailableTitle, exact: true }),
				).toBeVisible();
				await followLink(page, zh.liveBoard.hostOwn, "/matchmaker");
			});
		} finally {
			await context.close();
		}
	});
});
