import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { waitForHydration } from "../helpers/hydration";

// 獎狀產生器頁：內容最多時，橫式與直式都印成一張。只在 i18n project（Chromium）執行，因為只有 Chromium 能輸出 PDF。

const LOCALES = [
	{ from: "/tournament", path: "/award", text: zh.award },
	{ from: "/en/tournament", path: "/en/award", text: en.award },
] as const;
const PAPER_FORMATS = ["A4", "Letter"] as const;
const TEXT_MAX_LENGTH = 40;
const MIN_TARGET_HEIGHT = 44;
// 第一次請求這一頁時，開發伺服器要先編譯，換頁會比預設的 5 秒久
const NAVIGATION_TIMEOUT = 15_000;

async function pdfPages(page: Page, format: (typeof PAPER_FORMATS)[number]) {
	const margin = { top: "1cm", right: "1cm", bottom: "1cm", left: "1cm" };
	const pdf = (await page.pdf({ format, margin })).toString("latin1");
	const [, width, height] = /\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)/.exec(pdf) ?? [];
	// 每一頁各有一個 /Type /Page 物件；/Type /Pages 是頁面樹，不算
	return { count: pdf.match(/\/Type\s*\/Page\b/g)?.length ?? 0, isLandscape: Number(width) > Number(height) };
}

test("由賽程表頁進入，內容最多時橫式與直式都印成一頁", async ({ page }) => {
	test.setTimeout(120_000);
	await page.setViewportSize({ width: 320, height: 700 });
	for (const { from, path, text } of LOCALES) {
		await page.goto(from);
		const entry = page.getByRole("link", { name: text.entryLink, exact: true });
		await waitForHydration(entry);
		expect((await entry.boundingBox())!.height, path).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
		await entry.click();
		await expect(page).toHaveURL(path, { timeout: NAVIGATION_TIMEOUT });

		// 沒有空格可斷行、每個字又最寬
		const longest = "W".repeat(TEXT_MAX_LENGTH);
		await page.getByLabel(text.award, { exact: true }).selectOption("custom");
		for (const label of [text.customTitle, text.recipient, text.event]) {
			await page.getByLabel(label, { exact: true }).fill(longest);
		}
		await page.getByLabel(text.date, { exact: true }).fill("2026-12-30");
		expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);
		await page.evaluate(() => document.fonts.ready);
		for (const format of PAPER_FORMATS) {
			expect(await pdfPages(page, format), `${path} ${format} 橫式`).toEqual({ count: 1, isLandscape: true });
		}
		// 不支援具名頁面的瀏覽器會用直式，以樣式取消橫式來模擬
		await page.addStyleTag({ content: "@page award { size: auto; }" });
		for (const format of PAPER_FORMATS) {
			expect(await pdfPages(page, format), `${path} ${format} 直式`).toEqual({ count: 1, isLandscape: false });
		}

		await page.emulateMedia({ media: "print" });
		await expect(page.getByRole("region", { name: text.previewLabel, exact: true })).toBeVisible();
		await expect(page.locator("body > header")).toBeHidden();
		await expect(page.getByRole("heading", { level: 1 })).toBeHidden();
		await expect(page.getByLabel(text.award, { exact: true })).toBeHidden();
		// 還原成 null 而不是 screen：指定 screen 後，page.pdf() 會改用螢幕樣式輸出
		await page.emulateMedia({ media: null });
	}
});

test("其他頁面的列印方向不受影響", async ({ page }) => {
	await page.goto("/court-sign");
	await expect(page.getByRole("heading", { level: 1, name: zh.courtSign.heading, exact: true })).toBeVisible();
	expect(await pdfPages(page, "A4")).toEqual({ count: 1, isLandscape: false });
});

test("年份多打一位時頁面照常，不顯示日期", async ({ page }) => {
	await page.goto("/award");
	const event = page.getByLabel(zh.award.event, { exact: true });
	await waitForHydration(event);
	await event.fill("年終賽");
	// fill() 只接受四位數的年份；直接設值，等同使用者在日期欄多打一位
	await page.getByLabel(zh.award.date, { exact: true }).evaluate((input: HTMLInputElement) => {
		Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "20261-12-30");
		input.dispatchEvent(new Event("input", { bubbles: true }));
	});
	await expect(page.getByLabel(zh.award.date, { exact: true })).toHaveValue("20261-12-30");
	await expect(page.getByTestId("award-event")).toHaveText("年終賽");
});
