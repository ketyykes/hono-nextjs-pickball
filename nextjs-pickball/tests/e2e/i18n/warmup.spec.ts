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
		for (const width of [320, 375]) {
			await page.setViewportSize({ width, height: 640 });
			await page.goto(path);
			const start = page.getByRole("button", { name: text.start, exact: true });
			await waitForHydration(start);
			// 停住時鐘，只由 runFor 前進，剩幾秒才會固定；頁面的時間比真實時間快，要以頁面的為準
			await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
			await start.click();

			const pause = page.getByRole("button", { name: text.pause, exact: true });
			const top = async () => Math.round((await pause.boundingBox())!.y + (await page.evaluate(() => window.scrollY)));
			const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
			await expect(pause).toBeVisible();
			// 計時區被帶到導覽列下方
			const navbarBottom = await page.locator("header").first().evaluate((header) => header.getBoundingClientRect().bottom);
			const timer = page.getByRole("region", { name: text.timerLabel, exact: true });
			await expect
				.poll(async () => {
					const { y } = (await timer.boundingBox())!;
					return y >= navbarBottom && y < navbarBottom + 40;
				}, `${path} ${width}`)
				.toBe(true);
			const firstTop = await top();
			for (const move of WARMUP_MOVES) {
				const label = `${path} ${width} ${move}`;
				await expect(page.getByRole("heading", { level: 2, name: text[move].name, exact: true })).toBeVisible();
				expect(await top(), label).toBe(firstTop);
				expect(await fits(), label).toBe(true);
				// 剩一秒時字數不同，也不能讓按鈕移動
				await page.clock.runFor((MOVE_SECONDS - 1) * 1000);
				await expect(page.getByRole("timer")).toHaveText(/^1\D/);
				expect(await top(), `${label} 剩一秒`).toBe(firstTop);
				await page.clock.runFor(1000);
			}
			await expect(page.getByRole("heading", { level: 2, name: text.doneTitle, exact: true })).toBeVisible();
			await expect(page.getByRole("button", { name: text.again, exact: true })).toBeVisible();
			expect(await fits(), `${path} ${width} 完成`).toBe(true);
			await page.clock.resume();
		}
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
