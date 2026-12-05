import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import en from "@/messages/en.json";

// 英文語系下錄影離開確認的 E2E 驗收。
// 只在 recording project 執行：需要它的假攝影機旗標與相機權限。

const RECORDING_TIMER = /Recording \d{2}:\d{2} \/ \d{2}:\d{2}/;

function recordingRegion(page: Page): Locator {
	return page.getByRole("region", { name: en.recording.panel.region });
}

// 以「Recording 00:0N /」出現作為錄影確實進行的訊號，不使用固定等待。
async function startRecording(page: Page): Promise<void> {
	await page.getByRole("button", { name: en.recording.entry.label }).click();
	const video = recordingRegion(page).locator("video");
	await expect(video).toBeVisible();
	await expect
		.poll(() => video.evaluate((element) => (element as HTMLVideoElement).videoWidth))
		.toBeGreaterThan(0);
	await recordingRegion(page).getByRole("button", { name: en.recording.panel.start }).click();
	await expect(recordingRegion(page).getByText(RECORDING_TIMER)).toBeVisible();
}

test.describe("英文語系的錄影離開確認", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/en");
		await page.evaluate(() => {
			window.localStorage.clear();
		});
	});

	test("英文語系下錄影中確認離開後導向帶 /en 前綴的頁面", async ({ page }) => {
		await page.goto("/en/scoreboard");
		await startRecording(page);

		// 以 href 定位：navbar 文案翻譯與否都不影響這條測試
		await page.getByRole("banner").locator('a[href="/en/matchmaker"]').click();
		const alert = page.getByRole("alertdialog", { name: en.recording.leave.title });
		await alert.getByRole("button", { name: en.recording.leave.leave }).click();

		// 不用未錨定開頭的正規式：/en/en/matchmaker 也符合 /\/en\/matchmaker$/
		await expect(page).toHaveURL((url) => url.pathname === "/en/matchmaker");
		// 正面確認到達對戰頁；404 頁在中英文都有各自標題，兩者都要排除
		await expect(page.getByTestId("match-stage-region")).toBeVisible();
		await expect(page.getByText("Page not found")).toHaveCount(0);
		await expect(page.getByText("找不到這個頁面")).toHaveCount(0);
	});
});
