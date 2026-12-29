import { expect, test } from "@playwright/test";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { waitForHydration } from "../helpers/hydration";

// 從其他球類轉打匹克球頁：連結會直接開到某一種球，所以從錨點進入檢查。

const ANCHOR = "table-tennis";
const LOCALES = [
	{ home: "/", path: "/from-other-sports", text: zh.racketSwitch },
	{ home: "/en", path: "/en/from-other-sports", text: en.racketSwitch },
] as const;
const MIN_TARGET_HEIGHT = 44;
// 第一次請求這一頁時，開發伺服器要先編譯，換頁會比預設的 5 秒久
const NAVIGATION_TIMEOUT = 15_000;

test("由錨點開啟，兩種寬度的表格都不溢出", async ({ page }) => {
	test.setTimeout(120_000);
	for (const { path, text } of LOCALES) {
		for (const width of [320, 1280]) {
			const label = `${path} ${width}`;
			await page.setViewportSize({ width, height: 700 });
			// 只換 fragment 不會重新載入，先離開再開啟
			await page.goto("about:blank");
			await page.goto(`${path}#${ANCHOR}`);

			const name = page.locator(`[id="${ANCHOR}"] h2`);
			await expect(name).toHaveText(text.tableTennis.name);
			const navbarBottom = await page.locator("header").first().evaluate((header) => header.getBoundingClientRect().bottom);
			await expect
				.poll(async () => {
					const box = (await name.boundingBox())!;
					return box.y >= navbarBottom && box.y + box.height <= 700;
				}, label)
				.toBe(true);
			expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), label).toBe(true);
			// 欄寬固定，字太長會蓋到隔壁欄，不會撐開頁面
			const overflowing = await page
				.locator("main :is(th, td)")
				.evaluateAll((cells) => cells.filter((cell) => cell.scrollWidth > cell.clientWidth).map((cell) => cell.textContent));
			expect(overflowing, label).toEqual([]);
			const heights = await page
				.locator("main a")
				.evaluateAll((links) => links.map((link) => link.getBoundingClientRect().height));
			expect(heights, label).toHaveLength(6);
			expect(Math.min(...heights), label).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
		}
	}
});

test("首頁入口夠大且能到達", async ({ page }) => {
	test.setTimeout(120_000);
	await page.setViewportSize({ width: 375, height: 760 });
	for (const { home, path, text } of LOCALES) {
		await page.goto(home);
		const entry = page.getByRole("link", { name: text.entryLink, exact: true });
		await waitForHydration(entry);
		expect((await entry.boundingBox())!.height, path).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
		await entry.click();
		await expect(page).toHaveURL(path, { timeout: NAVIGATION_TIMEOUT });
		await expect(page.getByRole("heading", { level: 1, name: text.heading, exact: true })).toBeVisible();
	}
});
