import { expect, test } from "@playwright/test";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";

// iPhone 由主畫面開啟而名單為空時的說明。Playwright 不能模擬 display-mode，以替換 matchMedia 代替。

const NAVIGATION_TIMEOUT = 15_000;
test.use({
	userAgent:
		"Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1",
	viewport: { width: 320, height: 640 },
});

test("由主畫面開啟的說明不溢出，匯入連結可到達資料頁", async ({ page }) => {
	test.setTimeout(90_000);
	await page.route("**/api/session", (route) =>
		route.fulfill({
			json: { authEnabled: true, user: null, signInMethods: { google: true, emailPassword: false } },
		}),
	);
	await page.addInitScript(() => {
		const matchMedia = window.matchMedia.bind(window);
		window.matchMedia = (query) => matchMedia(query === "(display-mode: standalone)" ? "all" : query);
	});

	for (const { prefix, text, dataTitle } of [
		{ prefix: "", text: zh.players.homeScreen, dataTitle: zh.matchmakerData.page.title },
		{ prefix: "/en", text: en.players.homeScreen, dataTitle: en.matchmakerData.page.title },
	]) {
		await page.goto(`${prefix}/matchmaker/players`);
		const main = page.getByRole("main");
		await expect(main.getByText(text.message, { exact: true })).toBeVisible();
		const restore = main.getByRole("link", { name: text.restore, exact: true });
		const signIn = main.getByRole("link", { name: text.signIn, exact: true });
		await expect(signIn).toBeVisible();
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

		for (const link of [restore, signIn]) {
			expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
		}
		await restore.click();
		await expect(page).toHaveURL(`${prefix}/matchmaker/data`, { timeout: NAVIGATION_TIMEOUT });
		await expect(page.getByRole("heading", { level: 1, name: dataTitle, exact: true })).toBeVisible();
	}
});
