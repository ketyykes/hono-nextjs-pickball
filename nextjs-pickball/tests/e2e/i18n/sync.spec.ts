import { test, expect } from "@playwright/test";

import { SIGNED_IN_HINT_STORAGE_KEY } from "@/lib/auth/session-hint";
import en from "@/messages/en.json";

// 英文語系的同步提示。第一條停用 JavaScript，只看伺服器輸出，證明 matchmaker layout 與
// scoreboard page 的巢狀 provider 在 SSR 就送出 sync；第二條同時用到外殼的 localFallback
// 與頁面的 sync 兩個 provider。

const PENDING_ELEMENT = '[data-sync-status="pending"]';
const UNAVAILABLE_MAIN = 'main[data-sync-status="unavailable"]';

// test.use 會套用到所在 describe 的全部 test，停用 JavaScript 的情境因此獨立成一組
test.describe("英文語系的同步提示（只看伺服器輸出）", () => {
	test.use({ javaScriptEnabled: false });

	test("英文語系在 JavaScript 載入前的等待中提示為英文", async ({ page }) => {
		for (const path of ["/en/matchmaker", "/en/scoreboard"]) {
			await page.goto(path);
			const pending = page.locator(PENDING_ELEMENT).first();
			await expect(pending, `${path} 應顯示等待中`).toBeVisible();
			await expect(pending, `${path} 應顯示英文等待中文案`).toContainText(en.sync.dataPending);
		}
	});
});

test.describe("英文語系的同步提示（session 無法確認）", () => {
	test("英文語系在 session 無法確認時的提示、按鈕與本機備援提示為英文", async ({ page }) => {
		// 提示在文件載入前寫入，session 請求一律失敗，才會進入無法確認的狀態
		await page.addInitScript((key: string) => {
			window.localStorage.setItem(key, "1");
		}, SIGNED_IN_HINT_STORAGE_KEY);
		await page.route("**/api/session", (route) => route.fulfill({ status: 500, body: "" }));

		try {
			await page.goto("/en/matchmaker/players");

			const unavailable = page.locator(UNAVAILABLE_MAIN);
			await expect(unavailable).toBeVisible();
			await expect(unavailable.getByRole("status")).toHaveText(en.sync.loadFailed);
			const fallbackButton = unavailable.getByRole("button", { name: en.sync.localFallbackAction });
			await expect(fallbackButton).toBeVisible();

			await fallbackButton.click();

			await expect(page.getByText(en.localFallback.notice)).toBeVisible();
			await expect(page.locator("[data-sync-status]")).toHaveCount(0);
		} finally {
			await page.unrouteAll({ behavior: "ignoreErrors" });
		}
	});
});
