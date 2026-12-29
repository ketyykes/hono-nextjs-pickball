import { expect, test } from "@playwright/test";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { waitForHydration } from "../helpers/hydration";

// 握把與重量換算頁：由首頁的規格段落進入，兩個換算都能用。

const LOCALES = [
	{ home: "/", path: "/paddle-size", text: zh.paddleSize, grip: "選 4.25 吋（10.8 公分）" },
	{ home: "/en", path: "/en/paddle-size", text: en.paddleSize, grip: "Get a 4.25-inch grip (10.8 cm)" },
] as const;
const MIN_TARGET_HEIGHT = 44;
// 第一次請求這一頁時，開發伺服器要先編譯，換頁會比預設的 5 秒久
const NAVIGATION_TIMEOUT = 15_000;

test("由首頁規格段落進入，換算握把與重量時版面不移動", async ({ page }) => {
	test.setTimeout(120_000);
	await page.setViewportSize({ width: 320, height: 700 });
	for (const { home, path, text, grip } of LOCALES) {
		await page.goto(home);
		const entry = page.getByRole("link", { name: text.entryLink, exact: true });
		await waitForHydration(entry);
		expect((await entry.boundingBox())!.height, path).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
		await entry.click();
		await expect(page).toHaveURL(path, { timeout: NAVIGATION_TIMEOUT });

		const table = page.getByRole("table", { name: text.gripTable, exact: true });
		const tableTop = async () => (await table.boundingBox())!.y + (await page.evaluate(() => window.scrollY));
		const before = await tableTop();
		// 逐字輸入，和使用者一樣會經過「10.」這種中間狀態
		await page.getByLabel(text.handLength, { exact: true }).pressSequentially("10.8");
		await expect(page.getByText(grip, { exact: true })).toBeVisible();
		expect(await tableTop(), path).toBe(before);
		// 介於兩個尺寸之間時多一段說明，是最長的結果
		await page.getByLabel(text.handLength, { exact: true }).fill("11");
		await expect(page.getByText(text.gripBetween, { exact: true })).toBeVisible();
		expect(await tableTop(), `${path} 介於兩者之間`).toBe(before);

		await page.getByLabel(text.ounces, { exact: true }).pressSequentially("8.5");
		await expect(page.getByLabel(text.grams, { exact: true })).toHaveValue("241");
		await expect(page.getByText(text.heavy, { exact: true })).toBeVisible();

		expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);
		const overflowing = await page
			.locator("main :is(th, td)")
			.evaluateAll((cells) => cells.filter((cell) => cell.scrollWidth > cell.clientWidth).map((cell) => cell.textContent));
		expect(overflowing, path).toEqual([]);
	}
});
