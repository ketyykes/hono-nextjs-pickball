import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";

// 規則速查表：印成一張紙，以及手機寬度的版面。中英共用同一組檢查，只在 i18n project（Chromium）執行，
// 因為只有 Chromium 能輸出 PDF。

const LOCALES = [
	{ home: "/", path: "/cheatsheet", text: zh.cheatsheet },
	{ home: "/en", path: "/en/cheatsheet", text: en.cheatsheet },
] as const;
const PAPER_FORMATS = ["A4", "Letter"] as const;
const PHONE_VIEWPORTS = [
	{ width: 320, height: 640 },
	{ width: 375, height: 667 },
] as const;

async function countPdfPages(page: Page, format: (typeof PAPER_FORMATS)[number]): Promise<number> {
	const margin = { top: "1cm", right: "1cm", bottom: "1cm", left: "1cm" };
	const pdf = await page.pdf({ format, margin });
	// 每一頁各有一個 /Type /Page 物件；/Type /Pages 是頁面樹，不算
	return pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length ?? 0;
}

test("中英文速查表以 A4 與 Letter 都印成一頁", async ({ page }) => {
	// 首頁指南一定超過一頁，先確認計算方式有效
	await page.goto("/");
	expect(await countPdfPages(page, "A4")).toBeGreaterThan(1);

	for (const { path, text } of LOCALES) {
		await page.goto(path);
		await expect(page.getByRole("heading", { level: 1, name: text.heading, exact: true })).toBeVisible();
		await page.evaluate(() => document.fonts.ready);
		for (const format of PAPER_FORMATS) {
			expect(await countPdfPages(page, format), `${path} ${format}`).toBe(1);
		}

		await page.emulateMedia({ media: "print" });
		await expect(page.locator('[data-print="cheatsheet-source"]').last()).toBeVisible();
		await expect(page.locator('[data-print="cheatsheet-source"]').first()).toBeVisible();
		await expect(page.locator("body > header")).toBeHidden();
		await expect(page.getByRole("button", { name: text.print, exact: true })).toBeHidden();
		// 還原成 null 而不是 screen：指定 screen 後，page.pdf() 會改用螢幕樣式輸出
		await page.emulateMedia({ media: null });
	}
});

test("從首頁進入速查表，手機寬度不溢出", async ({ page }) => {
	for (const viewport of PHONE_VIEWPORTS) {
		await page.setViewportSize(viewport);
		for (const { home, path, text } of LOCALES) {
			const label = `${path} ${viewport.width}px`;
			await page.goto(home);
			await page.getByRole("link", { name: text.entryLink, exact: true }).click();
			await expect(page).toHaveURL((url) => url.pathname === path);
			await expect(page.getByRole("heading", { level: 1, name: text.heading, exact: true })).toBeVisible();
			await expect(page.locator('[data-print="cheatsheet-source"]:visible')).toHaveCount(0);

			const width = await page.evaluate(() => ({
				scroll: document.documentElement.scrollWidth,
				client: document.documentElement.clientWidth,
			}));
			expect(width.scroll, label).toBeLessThanOrEqual(width.client);
		}
	}
});
