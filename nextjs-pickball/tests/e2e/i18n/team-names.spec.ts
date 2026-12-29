import { expect, test } from "@playwright/test";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { waitForHydration } from "../helpers/hydration";

// 隊名靈感頁：由隊伍抽籤頁進入，抽一個再複製。

const LOCALES = [
	{ from: "/tournament/draw", path: "/team-names", text: zh.teamNames },
	{ from: "/en/tournament/draw", path: "/en/team-names", text: en.teamNames },
] as const;
const MIN_TARGET_HEIGHT = 44;
// 第一次請求這一頁時，開發伺服器要先編譯，換頁會比預設的 5 秒久
const NAVIGATION_TIMEOUT = 15_000;

test("由隊伍抽籤頁進入，抽隊名並複製", async ({ page }) => {
	test.setTimeout(120_000);
	// 各瀏覽器的剪貼簿權限不同，以替身記下寫入的內容
	await page.addInitScript(() => {
		const copied: string[] = [];
		Object.defineProperty(window, "copiedTexts", { value: copied });
		Object.defineProperty(navigator, "clipboard", {
			configurable: true,
			value: { writeText: async (content: string) => void copied.push(content) },
		});
	});
	await page.setViewportSize({ width: 320, height: 640 });
	for (const { from, path, text } of LOCALES) {
		await page.goto(from);
		const entry = page.getByRole("link", { name: text.entryLink, exact: true });
		await waitForHydration(entry);
		expect((await entry.boundingBox())!.height, path).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
		await entry.click();
		await expect(page).toHaveURL(path, { timeout: NAVIGATION_TIMEOUT });

		await page.getByRole("button", { name: text.draw, exact: true }).click();
		const drawn = await page.getByTestId("drawn-name").textContent();
		await expect(page.getByRole("listitem").filter({ hasText: drawn! }).first()).toBeAttached();
		await page.getByRole("button", { name: text.copy, exact: true }).click();
		await expect(page.getByText(text.copied, { exact: true })).toBeVisible();
		expect(await page.evaluate(() => (window as unknown as { copiedTexts: string[] }).copiedTexts.at(-1)), path).toBe(
			drawn,
		);

		const heights = await page
			.locator("main :is(a, button)")
			.evaluateAll((targets) => targets.map((target) => target.getBoundingClientRect().height));
		expect(Math.min(...heights), path).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
		expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);
	}
});
