import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { waitForHydration } from "../helpers/hydration";

// 臨打告示頁：內容最多時也印成一張紙。只在 i18n project（Chromium）執行，因為只有 Chromium 能輸出 PDF。

const LOCALES = [
	{ from: "/signup-post", path: "/court-sign", text: zh.courtSign, note: "週三晚上是新手場，" },
	{ from: "/en/signup-post", path: "/en/court-sign", text: en.courtSign, note: "Wednesday nights are for beginners. " },
] as const;
const PAPER_FORMATS = ["A4", "Letter"] as const;
const NOTE_MAX_LENGTH = 60;
const MIN_TARGET_HEIGHT = 44;
// 第一次請求這一頁時，開發伺服器要先編譯，換頁會比預設的 5 秒久
const NAVIGATION_TIMEOUT = 15_000;

async function countPdfPages(page: Page, format: (typeof PAPER_FORMATS)[number]): Promise<number> {
	const margin = { top: "1cm", right: "1cm", bottom: "1cm", left: "1cm" };
	const pdf = await page.pdf({ format, margin });
	// 每一頁各有一個 /Type /Page 物件；/Type /Pages 是頁面樹，不算
	return pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length ?? 0;
}

test("由開團文產生器頁進入，內容最多時也印成一頁", async ({ page }) => {
	test.setTimeout(120_000);
	await page.setViewportSize({ width: 320, height: 700 });
	for (const { from, path, text, note } of LOCALES) {
		await page.goto(from);
		const entry = page.getByRole("link", { name: text.entryLink, exact: true });
		await waitForHydration(entry);
		expect((await entry.boundingBox())!.height, path).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
		await entry.click();
		await expect(page).toHaveURL(path, { timeout: NAVIGATION_TIMEOUT });

		await page.getByLabel(text.rotation, { exact: true }).selectOption("winnersStay");
		await page.getByLabel(text.points, { exact: true }).selectOption("21");
		await page.getByLabel(text.note, { exact: true }).fill(note.repeat(NOTE_MAX_LENGTH).slice(0, NOTE_MAX_LENGTH));
		expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);
		await page.evaluate(() => document.fonts.ready);
		for (const format of PAPER_FORMATS) expect(await countPdfPages(page, format), `${path} ${format}`).toBe(1);
		// 沒有空格可斷行、每個字又最寬的補充
		await page.getByLabel(text.note, { exact: true }).fill("W".repeat(NOTE_MAX_LENGTH));
		for (const format of PAPER_FORMATS) expect(await countPdfPages(page, format), `${path} ${format} W`).toBe(1);

		// 升降場的步驟少一條，但每一條都比較長
		await page.getByLabel(text.rotation, { exact: true }).selectOption("kingCourt");
		for (const format of PAPER_FORMATS) expect(await countPdfPages(page, format), `${path} ${format} 升降場`).toBe(1);
		await page.getByLabel(text.rotation, { exact: true }).selectOption("winnersStay");

		await page.emulateMedia({ media: "print" });
		const sign = page.getByRole("region", { name: text.previewLabel, exact: true });
		await expect(sign.getByRole("listitem")).toHaveCount(6);
		await expect(sign.getByText(text.scan, { exact: true })).toBeVisible();
		await expect(page.locator("body > header")).toBeHidden();
		await expect(page.getByRole("heading", { level: 1 })).toBeHidden();
		await expect(page.getByRole("button", { name: text.print, exact: true })).toBeHidden();
		await expect(page.getByLabel(text.rotation, { exact: true })).toBeHidden();
		// 還原成 null 而不是 screen：指定 screen 後，page.pdf() 會改用螢幕樣式輸出
		await page.emulateMedia({ media: null });
	}
});
