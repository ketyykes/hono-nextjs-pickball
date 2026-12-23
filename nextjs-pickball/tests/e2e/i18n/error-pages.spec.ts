import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";

// 覆寫瀏覽器 API 讓畫面在渲染時丟錯，產品程式碼不加測試用的開關。
// 開發模式的除錯視窗會蓋在頁面上，按鈕因此以 dispatchEvent 觸發；
// 這裡必然有 console 錯誤，不收集。真實畫面由合併前的 preview 目視。

type BrokenWindow = Window & { __e2eBroken?: boolean; __e2eMarker?: boolean };

/** 計分板以這個查詢判斷橫直向（hooks/useOrientation.ts），只有該頁使用，丟錯會進入頁面錯誤頁。 */
async function breakOrientationQuery(page: Page): Promise<void> {
	await page.addInitScript(() => {
		const target = window as BrokenWindow;
		target.__e2eBroken = true;
		const original = window.matchMedia.bind(window);
		window.matchMedia = (query: string) => {
			if (target.__e2eBroken && query === "(orientation: landscape)") {
				throw new Error("e2e: simulated page error");
			}
			return original(query);
		};
	});
}

/** 導覽列以這個 API 讀取自己的高度（lib/navHeight.ts），丟錯會進入全站錯誤頁。 */
async function breakRootComputedStyle(page: Page): Promise<void> {
	await page.addInitScript(() => {
		const target = window as BrokenWindow;
		target.__e2eBroken = true;
		const original = window.getComputedStyle.bind(window);
		window.getComputedStyle = (element: Element, pseudo?: string | null) => {
			if (target.__e2eBroken && element === document.documentElement) {
				throw new Error("e2e: simulated shell error");
			}
			return original(element, pseudo);
		};
	});
}

async function repair(page: Page): Promise<void> {
	await page.evaluate(() => {
		(window as BrokenWindow).__e2eBroken = false;
	});
}

test("頁面內容出錯時顯示該語系的錯誤頁，按重試後恢復", async ({ page }) => {
	await breakOrientationQuery(page);
	const cases = [
		{ path: "/scoreboard", home: "/", messages: zh },
		{ path: "/en/scoreboard", home: "/en", messages: en },
	];
	for (const { path, home, messages } of cases) {
		await page.goto(path);
		const main = page.locator("main");
		const errorHeading = main.getByRole("heading", { level: 1, name: messages.errorPage.title, exact: true });
		await expect(errorHeading).toBeVisible();
		await expect(page.locator("body > header")).toBeVisible();
		await expect(main.getByRole("link", { name: messages.errorPage.backHome, exact: true })).toHaveAttribute(
			"href",
			home,
		);

		// 回首頁必須整頁載入：首頁自己出錯時，站內換頁的路徑沒有改變，錯誤畫面不會清除。
		// 站內換頁會保留 window 上的標記，整頁載入則不會。
		await page.evaluate(() => {
			(window as BrokenWindow).__e2eMarker = true;
		});
		await main.getByRole("link", { name: messages.errorPage.backHome, exact: true }).dispatchEvent("click");
		await expect.poll(() => new URL(page.url()).pathname).toBe(home);
		await expect(page.locator("main h1")).toBeVisible();
		expect(await page.evaluate(() => (window as BrokenWindow).__e2eMarker)).toBeUndefined();

		await page.goto(path);
		await expect(errorHeading).toBeVisible();
		await repair(page);
		await main.getByRole("button", { name: messages.errorPage.retry, exact: true }).dispatchEvent("click");

		await expect(errorHeading).toHaveCount(0);
		await expect(
			main.getByRole("heading", { level: 1, name: messages.navbar.links.scoreboard, exact: true }),
		).toHaveCount(1);
		expect(new URL(page.url()).pathname).toBe(path);
	}
});

test("導覽列出錯時顯示中英文並列的全站錯誤頁，按重試後恢復", async ({ page }) => {
	await breakRootComputedStyle(page);
	await page.goto("/en/quiz");
	await expect(page.getByRole("heading", { level: 1, name: zh.errorPage.title, exact: true })).toBeVisible();
	await expect(page.getByRole("heading", { level: 2, name: en.errorPage.title, exact: true })).toBeVisible();
	await expect(page.locator("body > header")).toHaveCount(0);

	await repair(page);
	await page.getByRole("button", { name: en.errorPage.retry, exact: true }).dispatchEvent("click");

	await expect(page.locator("body > header")).toBeVisible();
	await expect(page.locator("main h1")).toBeVisible();
	await expect(page.getByRole("heading", { name: en.errorPage.title, exact: true })).toHaveCount(0);
	expect(new URL(page.url()).pathname).toBe("/en/quiz");
});
