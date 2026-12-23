import { expect, test } from "@playwright/test";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { waitForHydration } from "../helpers/hydration";

// 術語表頁：連結會直接開到某個詞，所以從錨點進入檢查。

const ANCHOR = "erne";
const LOCALES = [
	{ path: "/glossary", text: zh.glossary },
	{ path: "/en/glossary", text: en.glossary },
] as const;

test("由錨點開啟術語並搜尋", async ({ page }) => {
	test.setTimeout(120_000);
	for (const { path, text } of LOCALES) {
		for (const width of [320, 1280]) {
			const label = `${path} ${width}`;
			await page.setViewportSize({ width, height: 700 });
			// 只換 fragment 不會重新載入，先離開再開啟
			await page.goto("about:blank");
			await page.goto(`${path}#${ANCHOR}`);
			const search = page.getByRole("searchbox", { name: text.searchLabel, exact: true });
			await waitForHydration(search);

			const term = page.locator(`[id="${ANCHOR}"]`);
			const navbarBottom = await page.locator("header").first().evaluate((header) => header.getBoundingClientRect().bottom);
			await expect
				.poll(async () => {
					const box = (await term.boundingBox())!;
					return box.y >= navbarBottom && box.y + box.height <= 700;
				}, label)
				.toBe(true);
			expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), label).toBe(true);
			expect((await search.boundingBox())!.height, label).toBeGreaterThanOrEqual(44);

			await search.fill("SIDE OUT");
			await expect(page.getByRole("status").filter({ hasText: text.resultLabel.trim() })).toHaveText(`${text.resultLabel}2`);
			await expect(page.locator("section dt")).toHaveCount(2);
			await expect(term).toHaveCount(0);
		}
	}
});
