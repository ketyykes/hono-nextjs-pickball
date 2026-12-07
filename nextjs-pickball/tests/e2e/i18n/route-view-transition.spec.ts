import { test, expect } from "@playwright/test";

import en from "@/messages/en.json";
import {
	beginAttempt,
	clearRecords,
	expectTransition,
	installViewTransitionProbe,
	runWithRetries,
	waitForTourHydrated,
} from "../helpers/view-transition-probe";

// 英文語系的換頁過場方向與中文相同。量測方式與重試規則見 helpers/view-transition-probe.ts。

test("英文首頁 CTA 與跳過按鈕播放與中文相同方向的過場", async ({ page }) => {
	// 最多三次嘗試，每次都含整頁載入與 hydration 等待；預設 30 秒會在判定前先逾時
	test.setTimeout(90_000);
	await installViewTransitionProbe(page);

	await runWithRetries(async () => {
		await beginAttempt(page, "/en");

		await page.getByRole("link", { name: en.home.tourCta }).click();
		await expect(page).toHaveURL(/\/en\/tour$/);
		await expect(page.locator('[data-stage-id="court-size"]')).toBeVisible();
		await expectTransition(page, "nav-forward");

		await waitForTourHydrated(page);
		await clearRecords(page);
		await page.getByRole("button", { name: en.tour.skip }).click();
		await expect(page).toHaveURL(/\/en\/?#court$/);
		await expect(page.locator("#court")).toBeVisible();
		await expectTransition(page, "nav-back");
	});
});
