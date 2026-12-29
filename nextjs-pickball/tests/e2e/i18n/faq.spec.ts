import { expect, test } from "@playwright/test";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { waitForHydration } from "../helpers/hydration";

// 新手常見問題頁：由首頁進入，再由答案前往詳細說明。

const LOCALES = [
	{ home: "/", path: "/faq", detail: "/warmup", text: zh.faq, detailHeading: zh.warmup.heading },
	{ home: "/en", path: "/en/faq", detail: "/en/warmup", text: en.faq, detailHeading: en.warmup.heading },
] as const;
const MIN_TARGET_HEIGHT = 44;
// 第一次請求這一頁時，開發伺服器要先編譯，換頁會比預設的 5 秒久
const NAVIGATION_TIMEOUT = 15_000;

test("由首頁進入，再由答案前往詳細說明", async ({ page }) => {
	test.setTimeout(120_000);
	await page.setViewportSize({ width: 320, height: 700 });
	for (const { home, path, detail, text, detailHeading } of LOCALES) {
		await page.goto(home);
		const entry = page.getByRole("link", { name: text.entryLink, exact: true });
		await waitForHydration(entry);
		expect((await entry.boundingBox())!.height, path).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
		await entry.click();
		await expect(page).toHaveURL(path, { timeout: NAVIGATION_TIMEOUT });
		await expect(page.getByRole("heading", { level: 1, name: text.heading, exact: true })).toBeVisible();

		expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);
		const heights = await page
			.locator("main a")
			.evaluateAll((links) => links.map((link) => link.getBoundingClientRect().height));
		expect(Math.min(...heights), path).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);

		await page.locator("#age").getByRole("link").click();
		await expect(page).toHaveURL(detail, { timeout: NAVIGATION_TIMEOUT });
		await expect(page.getByRole("heading", { level: 1, name: detailHeading, exact: true })).toBeVisible();
	}
});

test("由問題的錨點開啟時，問題在導覽列下方", async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 700 });
	await page.goto("/faq#length");
	const question = page.locator("#length h3");
	const navbarBottom = await page.locator("header").first().evaluate((header) => header.getBoundingClientRect().bottom);
	await expect
		.poll(async () => {
			const box = (await question.boundingBox())!;
			return box.y >= navbarBottom && box.y + box.height <= 700;
		})
		.toBe(true);
});
