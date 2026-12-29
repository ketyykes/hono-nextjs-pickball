import { expect, test } from "@playwright/test";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { waitForHydration } from "../helpers/hydration";

// 升降場玩法頁：由輪轉表頁進入，表格在窄螢幕不溢出。

const LOCALES = [
	{ prefix: "", text: zh.kingCourt },
	{ prefix: "/en", text: en.kingCourt },
] as const;
const MIN_TARGET_HEIGHT = 44;
// 第一次請求這一頁時，開發伺服器要先編譯，換頁會比預設的 5 秒久
const NAVIGATION_TIMEOUT = 15_000;

test("由輪轉表頁進入，兩種寬度都不溢出", async ({ page }) => {
	test.setTimeout(120_000);
	for (const { prefix, text } of LOCALES) {
		await page.setViewportSize({ width: 320, height: 700 });
		await page.goto(`${prefix}/rotation`);
		const entry = page.getByRole("link", { name: text.entryLink });
		await waitForHydration(entry);
		await entry.scrollIntoViewIfNeeded();
		expect((await entry.boundingBox())!.height, prefix).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
		await entry.click();
		await expect(page).toHaveURL(`${prefix}/king-of-the-court`, { timeout: NAVIGATION_TIMEOUT });
		await expect(page.getByRole("heading", { level: 1, name: text.heading, exact: true })).toBeVisible();

		for (const width of [320, 1280]) {
			await page.setViewportSize({ width, height: 700 });
			const label = `${prefix}/king-of-the-court ${width}`;
			expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), label).toBe(true);
			// 欄寬固定，字太長會蓋到隔壁欄，不會撐開頁面
			const overflowing = await page
				.locator("main :is(th, td)")
				.evaluateAll((cells) => cells.filter((cell) => cell.scrollWidth > cell.clientWidth).map((cell) => cell.textContent));
			expect(overflowing, label).toEqual([]);
			const heights = await page
				.locator("main a")
				.evaluateAll((links) => links.map((link) => link.getBoundingClientRect().height));
			expect(Math.min(...heights), label).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
		}
	}
});
