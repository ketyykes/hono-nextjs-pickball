import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { createTranslator } from "next-intl";

import en from "@/messages/en.json";

// 英文版的「下一步」入口要留在 /en：單元測試的連結替身不補語系前綴，只有瀏覽器驗得到。
// 流程與 specs/next-step.spec.ts 相同，文案一律取自 en.json。

const QUESTION_COUNT = 10;
// 目的頁第一次開啟時 dev server 要先編譯，網址會晚於預設的 5 秒才改變
const NAVIGATION_TIMEOUT = 15_000;

// 缺 key 或 ICU 參數時 createTranslator 預設回傳 key 路徑，所以遇錯一律拋出
const tQuiz = createTranslator({
	locale: "en",
	messages: en,
	namespace: "quiz",
	onError: (error) => {
		throw error;
	},
});

type Destination = "/en/quiz" | "/en/scoreboard" | "/en/matchmaker";

function questionProgress(page: Page, current: number): Locator {
	return page.getByText(tQuiz("progress", { current, total: QUESTION_COUNT }), { exact: true });
}

function destinationContent(page: Page, destination: Destination): Locator {
	switch (destination) {
		case "/en/quiz":
			return questionProgress(page, 1);
		case "/en/scoreboard":
			return page.getByText(en.scoreboard.teams.us, { exact: true });
		case "/en/matchmaker":
			return page.getByRole("heading", { level: 1, name: en.matchStage.page.title, exact: true });
	}
}

async function followLink(page: Page, name: string, destination: Destination): Promise<void> {
	const link = page.getByRole("link", { name, exact: true });
	await link.scrollIntoViewIfNeeded();
	await link.click();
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
	await expect(page.locator("html")).toHaveAttribute("lang", "en");
}

/** 每題點第一個選項（選項區緊接在題目 h2 之後），直到進入結果頁。 */
async function answerAllQuestions(page: Page): Promise<void> {
	for (let number = 1; number <= QUESTION_COUNT; number++) {
		await expect(questionProgress(page, number)).toBeVisible();
		await page.locator("h2 + div").getByRole("button").first().click();
		const nextName = number === QUESTION_COUNT ? en.quiz.seeResults : en.quiz.nextQuestion;
		await page.getByRole("button", { name: nextName, exact: true }).click();
	}
}

test("英文版各頁的下一步入口導向英文頁面", async ({ browser }) => {
	// 六個入口加上一整輪作答，可能超過預設逾時
	test.slow();
	// 減少動態時互動體驗的結尾場景直接停在終點，不必等進場動畫
	const context = await browser.newContext({ reducedMotion: "reduce" });
	try {
		const page = await context.newPage();

		const { quizLink, scoreboardLink, matchmakerLink } = en.guide.conclusion;
		const entries: readonly [name: string, destination: Destination][] = [
			[quizLink, "/en/quiz"],
			[scoreboardLink, "/en/scoreboard"],
			[matchmakerLink, "/en/matchmaker"],
		];
		for (const [name, destination] of entries) {
			await test.step(`/en -> ${destination}`, async () => {
				await page.goto("/en");
				await followLink(page, name, destination);
			});
		}

		await test.step("/en/tour -> /en/quiz", async () => {
			await page.goto("/en/tour");
			await page.locator('[data-stage-id="closing"]').scrollIntoViewIfNeeded();
			await followLink(page, en.tour.quizLink, "/en/quiz");
		});

		await test.step("/en/quiz -> /en/scoreboard", async () => {
			await answerAllQuestions(page);
			await followLink(page, en.quiz.result.openScoreboard, "/en/scoreboard");
		});

		await test.step("/en/live -> /en/matchmaker", async () => {
			await page.goto("/en/live");
			await expect(
				page.getByRole("heading", { level: 1, name: en.liveBoard.unavailableTitle, exact: true }),
			).toBeVisible();
			await followLink(page, en.liveBoard.hostOwn, "/en/matchmaker");
		});
	} finally {
		await context.close();
	}
});
