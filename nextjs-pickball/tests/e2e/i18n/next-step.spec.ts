import { test, expect } from "@playwright/test";

import en from "@/messages/en.json";
import { createNextStepFlow } from "../helpers/next-step";
import type { NextStepDestination } from "../helpers/next-step";

// 英文版的「下一步」入口要留在 /en：單元測試的連結替身不補語系前綴，只有瀏覽器驗得到。
// 流程與 specs/next-step.spec.ts 相同，文案一律取自 en.json。

const { followLink, answerAllQuestions } = createNextStepFlow({
	locale: "en",
	messages: en,
	pathPrefix: "/en",
});

test("英文版各頁的下一步入口導向英文頁面", async ({ browser }) => {
	// 六個入口加上一整輪作答，可能超過預設逾時
	test.slow();
	// 減少動態時互動體驗的結尾場景直接停在終點，不必等進場動畫
	const context = await browser.newContext({ reducedMotion: "reduce" });
	try {
		const page = await context.newPage();

		const { quizLink, scoreboardLink, matchmakerLink } = en.guide.conclusion;
		const entries: readonly [name: string, destination: NextStepDestination][] = [
			[quizLink, "/quiz"],
			[scoreboardLink, "/scoreboard"],
			[matchmakerLink, "/matchmaker"],
		];
		for (const [name, destination] of entries) {
			await test.step(`/en -> /en${destination}`, async () => {
				await page.goto("/en");
				await followLink(page, name, destination);
			});
		}

		await test.step("/en/tour -> /en/quiz", async () => {
			await page.goto("/en/tour");
			await page.locator('[data-stage-id="closing"]').scrollIntoViewIfNeeded();
			await followLink(page, en.tour.quizLink, "/quiz");
		});

		await test.step("/en/quiz -> /en/scoreboard", async () => {
			await answerAllQuestions(page);
			await followLink(page, en.quiz.result.openScoreboard, "/scoreboard");
		});

		await test.step("/en/live -> /en/matchmaker", async () => {
			await page.goto("/en/live");
			await expect(
				page.getByRole("heading", { level: 1, name: en.liveBoard.unavailableTitle, exact: true }),
			).toBeVisible();
			await followLink(page, en.liveBoard.hostOwn, "/matchmaker");
		});
	} finally {
		await context.close();
	}
});
