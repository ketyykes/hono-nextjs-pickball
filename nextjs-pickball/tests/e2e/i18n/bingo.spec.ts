import { expect, test } from "@playwright/test";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CARD_CELLS } from "@/lib/bingo/card";
import { waitForHydration } from "../helpers/hydration";

// 賓果頁：最窄的手機放得下每一題，而且重新開啟後卡片還在。

const LOCALES = [
	{ from: "/open-play", path: "/bingo", text: zh.bingo, oneLine: "連成 1 條線！" },
	{ from: "/en/open-play", path: "/en/bingo", text: en.bingo, oneLine: "1 line!" },
] as const;
const MIN_TARGET_HEIGHT = 44;
// 第一次請求這一頁時，開發伺服器要先編譯，換頁會比預設的 5 秒久
const NAVIGATION_TIMEOUT = 15_000;

test("最窄的手機上每一題都放得進格子", async ({ page }) => {
	test.setTimeout(120_000);
	for (const { path, text } of LOCALES) {
		await page.setViewportSize({ width: 320, height: 640 });
		// 每張卡抽 16 題，換到每一題都出現過為止
		const seen = new Set<string>();
		await page.goto(path);
		const cells = page.getByRole("group", { name: text.cardLabel }).getByRole("button");
		await expect(cells).toHaveCount(CARD_CELLS, { timeout: NAVIGATION_TIMEOUT });
		for (let round = 0; round < 40 && seen.size < Object.keys(text.items).length; round++) {
			for (const content of await cells.allTextContents()) seen.add(content);
			const overflowing = await cells.evaluateAll((buttons) =>
				buttons
					.filter((cell) => cell.scrollWidth > cell.clientWidth || cell.scrollHeight > cell.clientHeight)
					.map((cell) => cell.textContent),
			);
			expect(overflowing, path).toEqual([]);
			// 字太多時格子會被撐高，同一張卡的格子必須等高
			const heights = await cells.evaluateAll((buttons) =>
				buttons.map((cell) => Math.round(cell.getBoundingClientRect().height)),
			);
			expect(new Set(heights).size, `${path} ${heights.join(",")}`).toBe(1);
			await page.getByRole("button", { name: text.newCard, exact: true }).click();
		}
		expect(seen.size, path).toBe(Object.keys(text.items).length);
		expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);
	}
});

test("由第一次去臨打頁進入，重新整理後記號還在", async ({ page }) => {
	test.setTimeout(120_000);
	await page.setViewportSize({ width: 375, height: 760 });
	for (const { from, path, text, oneLine } of LOCALES) {
		await page.goto(from);
		const entry = page.getByRole("link", { name: text.entryLink, exact: true });
		await waitForHydration(entry);
		expect((await entry.boundingBox())!.height, path).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
		await entry.click();
		await expect(page).toHaveURL(path, { timeout: NAVIGATION_TIMEOUT });

		const cells = page.getByRole("group", { name: text.cardLabel }).getByRole("button");
		await expect(cells).toHaveCount(CARD_CELLS, { timeout: NAVIGATION_TIMEOUT });
		await page.getByRole("button", { name: text.clear, exact: true }).click();
		for (const index of [0, 5, 10, 15]) await cells.nth(index).click();
		await expect(page.getByRole("status").filter({ hasText: oneLine })).toBeVisible();
		const contents = await cells.allTextContents();

		await page.reload();
		await expect(cells).toHaveCount(CARD_CELLS, { timeout: NAVIGATION_TIMEOUT });
		expect(await cells.allTextContents()).toEqual(contents);
		for (const index of [0, 5, 10, 15]) await expect(cells.nth(index)).toHaveAttribute("aria-pressed", "true");
		await expect(page.locator('[aria-pressed="true"]')).toHaveCount(4);
		await expect(page.getByRole("status").filter({ hasText: oneLine })).toBeVisible();
	}
});
