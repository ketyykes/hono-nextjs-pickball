import { expect, test } from "@playwright/test";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { MOVE_SECONDS, WARMUP_MOVES } from "@/data/warmup";
import { waitForHydration } from "../helpers/hydration";

// 暖身頁：以假時鐘快轉，不必真的等五分鐘。

const LOCALES = [
	{ drills: "/drills", path: "/warmup", text: zh.warmup },
	{ drills: "/en/drills", path: "/en/warmup", text: en.warmup },
] as const;
const MIN_TARGET_HEIGHT = 44;
// 第一次請求這一頁時，開發伺服器要先編譯，換頁會比預設的 5 秒久
const NAVIGATION_TIMEOUT = 15_000;

test("跟著倒數做完全部動作，換動作時按鈕不移動", async ({ page }) => {
	test.setTimeout(120_000);
	await page.clock.install();
	for (const { path, text } of LOCALES) {
		await page.setViewportSize({ width: 320, height: 640 });
		await page.goto(path);
		const start = page.getByRole("button", { name: text.start, exact: true });
		await waitForHydration(start);
		await start.click();

		const pause = page.getByRole("button", { name: text.pause, exact: true });
		const top = async () => (await pause.boundingBox())!.y;
		await expect(page.getByRole("heading", { level: 2, name: text[WARMUP_MOVES[0]].name, exact: true })).toBeVisible();
		const firstTop = await top();
		for (const move of WARMUP_MOVES.slice(1)) {
			await page.clock.runFor(MOVE_SECONDS * 1000);
			await expect(page.getByRole("heading", { level: 2, name: text[move].name, exact: true })).toBeVisible();
			expect(await top(), `${path} ${move}`).toBe(firstTop);
			expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), move).toBe(true);
		}
		await page.clock.runFor(MOVE_SECONDS * 1000);
		await expect(page.getByRole("heading", { level: 2, name: text.doneTitle, exact: true })).toBeVisible();
		await expect(page.getByRole("button", { name: text.again, exact: true })).toBeVisible();
	}
});

test("練習菜單頁的入口夠大且能到達", async ({ page }) => {
	test.setTimeout(120_000);
	await page.setViewportSize({ width: 375, height: 760 });
	for (const { drills, path, text } of LOCALES) {
		await page.goto(drills);
		const entry = page.getByRole("link", { name: text.entryLink, exact: true });
		await waitForHydration(entry);
		expect((await entry.boundingBox())!.height, path).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
		await entry.click();
		await expect(page).toHaveURL(path, { timeout: NAVIGATION_TIMEOUT });
		await expect(page.getByRole("heading", { level: 1, name: text.heading, exact: true })).toBeVisible();
	}
});
