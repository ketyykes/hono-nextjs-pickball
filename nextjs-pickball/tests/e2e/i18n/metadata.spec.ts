import { test, expect } from "@playwright/test";

import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";

// 各頁 <title> 與 meta description 依語系產生。英文期望值取自翻譯檔，
// 中文期望值寫死為變更前的字面值，才能證明中文零差異；
// 對戰分配五頁為新增的標題，寫死為定稿值。

interface PageCase {
	path: string;
	enTitle: string;
	enDescription: string | undefined;
	zhPath: string;
	zhTitle: string;
}

const PAGE_CASES: readonly PageCase[] = [
	{
		path: "/en/login",
		enTitle: en.login.metaTitle,
		enDescription: undefined,
		zhPath: "/login",
		zhTitle: "登入 | 匹克球指南",
	},
	{
		path: "/en/scoreboard",
		enTitle: en.scoreboard.metaTitle,
		enDescription: en.scoreboard.metaDescription,
		zhPath: "/scoreboard",
		zhTitle: "計分板 | 匹克球指南",
	},
	{
		path: "/en/tour",
		enTitle: en.tour.metaTitle,
		enDescription: en.tour.metaDescription,
		zhPath: "/tour",
		zhTitle: "匹克球新手完全入門 · 互動體驗 | 匹克球指南",
	},
	{
		path: "/en/quiz",
		enTitle: en.quiz.metaTitle,
		enDescription: en.quiz.metaDescription,
		zhPath: "/quiz",
		zhTitle: "規則隨堂測驗 | 匹克球指南",
	},
	{
		path: "/en/health",
		enTitle: en.health.metaTitle,
		enDescription: undefined,
		zhPath: "/health",
		zhTitle: "API 連線狀態 | 匹克球指南",
	},
	{
		path: "/en/matchmaker",
		enTitle: en.matchStage.metaTitle,
		enDescription: en.matchStage.metaDescription,
		zhPath: "/matchmaker",
		zhTitle: "對戰分配 | 匹克球指南",
	},
	{
		path: "/en/matchmaker/players",
		enTitle: en.players.metaTitle,
		enDescription: en.players.metaDescription,
		zhPath: "/matchmaker/players",
		zhTitle: "參賽者名單 | 匹克球指南",
	},
	{
		path: "/en/matchmaker/history",
		enTitle: en.matchmakerHistory.metaTitle,
		enDescription: en.matchmakerHistory.metaDescription,
		zhPath: "/matchmaker/history",
		zhTitle: "對戰歷史 | 匹克球指南",
	},
	{
		path: "/en/matchmaker/stats",
		enTitle: en.matchmakerStats.metaTitle,
		enDescription: en.matchmakerStats.metaDescription,
		zhPath: "/matchmaker/stats",
		zhTitle: "球員統計 | 匹克球指南",
	},
	{
		path: "/en/matchmaker/data",
		enTitle: en.matchmakerData.metaTitle,
		enDescription: en.matchmakerData.metaDescription,
		zhPath: "/matchmaker/data",
		zhTitle: "資料匯入匯出 | 匹克球指南",
	},
];

test.describe("各頁 metadata", () => {
	test("英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文", async ({ page }) => {
		test.setTimeout(240_000);
		for (const pageCase of PAGE_CASES) {
			await page.goto(pageCase.path);
			await expect(page, pageCase.path).toHaveTitle(pageCase.enTitle);
			expect(await page.title(), pageCase.path).not.toMatch(CJK_PATTERN);

			if (pageCase.enDescription !== undefined) {
				const description = page.locator('meta[name="description"]');
				await expect(description, pageCase.path).toHaveAttribute(
					"content",
					pageCase.enDescription,
				);
				const content = (await description.getAttribute("content")) ?? "";
				expect(content, pageCase.path).not.toMatch(CJK_PATTERN);
			}

			await page.goto(pageCase.zhPath);
			await expect(page, pageCase.zhPath).toHaveTitle(pageCase.zhTitle);
		}
	});
});
