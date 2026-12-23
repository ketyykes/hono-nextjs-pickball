import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";

// 對話框右上角關閉鈕的名稱依語系。單元測試的 provider 替身不檢查範圍登記，
// 漏登記 ui namespace 只有在這裡才看得到 MISSING_MESSAGE。

const RALLY_US = /^Rally to Us/;

// 收集 console error 與未捕捉的例外；next-intl 缺翻譯時以 MISSING_MESSAGE 回報
function collectErrors(page: Page): string[] {
	const errors: string[] = [];
	page.on("console", (message) => {
		if (message.type() === "error") errors.push(message.text());
	});
	page.on("pageerror", (error) => errors.push(error.message));
	return errors;
}

function missingMessages(errors: string[]): string[] {
	return errors.filter((message) => message.includes("MISSING_MESSAGE"));
}

test.describe("對話框關閉鈕的語系", () => {
	test("參賽者頁對話框右上角的關閉鈕依語系命名", async ({ page }) => {
		const errors = collectErrors(page);

		await page.goto("/en/matchmaker/players");
		await page.getByRole("main").getByRole("button", { name: en.players.page.add, exact: true }).click();
		const enDialog = page.getByRole("dialog");
		await expect(enDialog).toBeVisible();
		await expect(enDialog.locator('[data-slot="dialog-close"]')).toHaveAccessibleName(en.ui.dialog.close);

		await page.goto("/matchmaker/players");
		await page.getByRole("main").getByRole("button", { name: zhTW.players.page.add, exact: true }).click();
		const zhDialog = page.getByRole("dialog");
		await expect(zhDialog).toBeVisible();
		await expect(zhDialog.locator('[data-slot="dialog-close"]')).toHaveAccessibleName(zhTW.ui.dialog.close);

		expect(missingMessages(errors), "console 不應有 MISSING_MESSAGE").toEqual([]);
	});

	test("英文計分板結束對話框右上角的關閉鈕為英文", async ({ page }) => {
		const errors = collectErrors(page);

		await page.goto("/en/scoreboard");
		const rallyUs = page.getByRole("button", { name: RALLY_US });
		await expect(rallyUs).toBeVisible();
		await rallyUs.click();
		// 分數出現才代表已 hydration、點擊有效；之後再補足剩下的 10 球
		await expect(page.getByLabel(/^Us: 1 point$/)).toBeVisible();
		for (let i = 0; i < 10; i++) {
			await rallyUs.click();
		}

		const dialog = page.getByRole("dialog");
		await expect(dialog).toBeVisible();
		await expect(dialog.locator('[data-slot="dialog-close"]')).toHaveAccessibleName(en.ui.dialog.close);

		expect(missingMessages(errors), "console 不應有 MISSING_MESSAGE").toEqual([]);
	});

	test("英文新增參賽者對話框在 375x667 疊在導覽列之上", async ({ page }) => {
		const NAVBAR_HEIGHT = 56;
		await page.setViewportSize({ width: 375, height: 667 });
		await page.goto("/en/matchmaker/players");
		await page.getByRole("main").getByRole("button", { name: en.players.page.add, exact: true }).click();
		const dialog = page.getByRole("dialog", { name: en.players.dialog.addTitle });
		await expect(dialog).toBeVisible();
		// 開啟動畫會縮放對話框，結束後才量座標
		await expect
			.poll(() =>
				dialog.evaluate((element) =>
					element.getAnimations().some((animation) => animation.playState === "running"),
				),
			)
			.toBe(false);

		const title = await dialog.locator('[data-slot="dialog-title"]').evaluate((element) => {
			const box = element.getBoundingClientRect();
			const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
			return { top: box.top, isHit: hit !== null && element.contains(hit) };
		});
		// 標題要真的落在導覽列的範圍內，命中檢查才有意義
		expect(title.top).toBeLessThan(NAVBAR_HEIGHT);
		expect(title.isHit, "標題中心應命中標題").toBe(true);
	});
});
