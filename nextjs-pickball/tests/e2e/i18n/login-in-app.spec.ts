import { test, expect } from "@playwright/test";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";

// 在 LINE 內建瀏覽器開啟登入頁。只能驗證版面與連結；LINE 是否真的跳出瀏覽器須以實機確認。

test.use({
	userAgent:
		"Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari Line/15.12.1",
	viewport: { width: 320, height: 640 },
});

test("LINE 內的登入頁提示改用瀏覽器且不溢出", async ({ page }) => {
	await page.route("**/api/session", (route) =>
		route.fulfill({
			json: { authEnabled: true, user: null, signInMethods: { google: true, emailPassword: false } },
		}),
	);

	for (const { path, text } of [
		{ path: "/login", text: zh.login },
		{ path: "/en/login", text: en.login },
	]) {
		await page.goto(path);
		const main = page.getByRole("main");
		const link = main.getByRole("link", { name: text.openInBrowser, exact: true });
		await expect(link).toBeVisible();
		await expect(main.getByText(text.inAppLine, { exact: true })).toBeVisible();
		await expect(main.getByRole("button", { name: text.googleSignIn, exact: true })).toBeEnabled();
		expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

		// 整頁導覽才會讓 LINE 看到新網址
		const navigation = page.waitForRequest((request) => request.isNavigationRequest());
		await link.click();
		expect(new URL((await navigation).url()).search).toBe("?openExternalBrowser=1");
		await expect(page).toHaveURL(`${path}?openExternalBrowser=1`);
		await expect(link).toBeVisible();
	}
});
