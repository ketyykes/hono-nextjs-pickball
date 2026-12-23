import { test, expect } from "@playwright/test";

import zh from "@/messages/zh-TW.json";
import { createNextStepFlow } from "../helpers/next-step";
import type { NextStepDestination } from "../helpers/next-step";

// 各頁讀完或看完之後的「下一步」入口：首頁結語、互動體驗結尾、測驗結果頁與失效的即時看板。
// 文案一律取自 zh-TW.json；導向判定與作答步驟見 helpers/next-step.ts。

const { followLink, answerAllQuestions } = createNextStepFlow({
	locale: "zh-TW",
	messages: zh,
	pathPrefix: "",
});

test.describe("下一步入口", () => {
	test("首頁結語的三個入口導向測驗、計分板與對戰分配", async ({ page }) => {
		const { quizLink, scoreboardLink, matchmakerLink } = zh.guide.conclusion;
		const entries: readonly [name: string, destination: NextStepDestination][] = [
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
