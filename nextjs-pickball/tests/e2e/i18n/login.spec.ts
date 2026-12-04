import { test, expect } from "@playwright/test";
import type { Route } from "@playwright/test";

import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";

// 英文登入頁。/api/session 以 page.route 回固定快照，不依賴後端 .dev.vars 的登入方式設定；
// 同時驗證巢狀 provider 實際送出了 login 與 account 兩個 namespace（缺 key 會顯示 key 字串或報錯）。

const SESSION_TIMEOUT = 15_000;

test.describe("英文登入頁", () => {
	test("英文登入頁的標題、表單與按鈕為英文且不含中日韓字元", async ({ page }) => {
		await page.route("**/api/session", async (route: Route) => {
			await route.fulfill({
				json: {
					authEnabled: true,
					user: null,
					signInMethods: { google: true, emailPassword: true },
				},
			});
		});

		await page.goto("/en/login");

		await expect(page.locator("html")).toHaveAttribute("lang", "en");
		await expect(page).toHaveTitle(en.login.metaTitle);

		const main = page.getByRole("main");
		await expect(main.getByRole("button", { name: en.login.googleSignIn })).toBeVisible({
			timeout: SESSION_TIMEOUT,
		});
		await expect(main.getByLabel(en.login.email)).toBeVisible();
		await expect(main.getByLabel(en.login.password)).toBeVisible();
		await expect(main.getByRole("button", { name: en.account.signIn, exact: true })).toBeVisible();

		const text = await main.innerText();
		expect(text).not.toMatch(CJK_PATTERN);
	});
});
