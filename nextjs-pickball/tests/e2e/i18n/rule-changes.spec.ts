import { expect, test } from "@playwright/test";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { waitForHydration } from "../helpers/hydration";

// 規則變更頁：由常見爭議頁進入，再由錨點直接開到某一條。

const LOCALES = [
	{ prefix: "", text: zh.ruleChanges },
	{ prefix: "/en", text: en.ruleChanges },
] as const;
const ANCHOR = "coaching";
const MIN_TARGET_HEIGHT = 44;
// 第一次請求這一頁時，開發伺服器要先編譯，換頁會比預設的 5 秒久
const NAVIGATION_TIMEOUT = 15_000;

test("由常見爭議頁進入，兩種寬度都不溢出", async ({ page }) => {
	test.setTimeout(120_000);
	for (const { prefix, text } of LOCALES) {
		await page.setViewportSize({ width: 320, height: 700 });
		await page.goto(`${prefix}/rulings`);
		const entry = page.getByRole("link", { name: text.entryLink, exact: true });
		await waitForHydration(entry);
		expect((await entry.boundingBox())!.height, prefix).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
		await entry.click();
		await expect(page).toHaveURL(`${prefix}/rule-changes`, { timeout: NAVIGATION_TIMEOUT });
		await expect(page.getByRole("heading", { level: 1, name: text.heading, exact: true })).toBeVisible();

		for (const width of [320, 1280]) {
			await page.setViewportSize({ width, height: 700 });
			const label = `${prefix}/rule-changes ${width}`;
			expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), label).toBe(true);
			const heights = await page
				.locator("main a")
				.evaluateAll((links) => links.map((link) => link.getBoundingClientRect().height));
			expect(Math.min(...heights), label).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
		}
	}
});

test("由錨點開啟時，那一條的標題不被導覽列蓋住", async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 700 });
	await page.goto(`/rule-changes#${ANCHOR}`);
	const heading = page.getByRole("heading", { level: 3, name: zh.ruleChanges.coaching.name, exact: true });
	await expect(heading).toBeInViewport();
	const navbarBottom = await page.locator("header").first().evaluate((header) => header.getBoundingClientRect().bottom);
	await expect.poll(async () => (await heading.boundingBox())!.y).toBeGreaterThanOrEqual(navbarBottom);
});

test("首頁與速查表的入口夠大且能到達", async ({ page }) => {
	test.setTimeout(120_000);
	await page.setViewportSize({ width: 320, height: 700 });
	for (const { prefix, text } of LOCALES) {
		for (const from of [prefix || "/", `${prefix}/cheatsheet`]) {
			await page.goto(from);
			const entry = page.getByRole("link", { name: text.entryLink, exact: true });
			await waitForHydration(entry);
			await entry.scrollIntoViewIfNeeded();
			expect((await entry.boundingBox())!.height, from).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
			await entry.click();
			await expect(page).toHaveURL(`${prefix}/rule-changes`, { timeout: NAVIGATION_TIMEOUT });
		}
	}
});
