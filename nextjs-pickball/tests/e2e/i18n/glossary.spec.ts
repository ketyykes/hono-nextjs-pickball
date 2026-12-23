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

test("停用 JavaScript 時列出全部術語", async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	for (const { path, text } of LOCALES) {
		await page.goto(path);
		const names = Object.values(text).flatMap((value) => (typeof value === "string" ? [] : [value.name]));
		await expect(page.locator("section dt")).toHaveCount(names.length);
		await expect(page.locator("section dd").last()).toBeVisible();
	}
	await context.close();
});

test("首頁入口夠大且能到達術語表", async ({ page }) => {
	test.setTimeout(120_000);
	await page.setViewportSize({ width: 375, height: 760 });
	for (const { path, text } of LOCALES) {
		await page.goto(path.replace("/glossary", "") || "/");
		const entry = page.getByRole("link", { name: text.entryLink, exact: true });
		await waitForHydration(entry);
		expect((await entry.boundingBox())!.height, path).toBeGreaterThanOrEqual(44);
		await entry.click();
		await expect(page).toHaveURL(path);
		await expect(page.getByRole("heading", { level: 1, name: text.heading, exact: true })).toBeVisible();
	}
});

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
