import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import { LOCALE_NATIVE_NAMES } from "@/i18n/locale-names";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";

// 錄影中按語系切換鈕的離開確認。只在 recording project 執行：需要它的假攝影機旗標與相機權限。
// 確認離開後走的是計分板既有的跨語系 soft navigation（router.push 帶 locale），
// 所以驗收以落地網址、<html lang> 與「不是 404」為準，不以畫面上某段文字是否出現為主要判準。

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

test.describe("錄影中切換語系", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/en");
		await page.evaluate(() => {
			window.localStorage.clear();
		});
	});

	test("錄影中按語系切換鈕先確認，確認離開後前往另一語系", async ({ page }) => {
		await page.goto("/en/scoreboard?x=1");
		await startRecording(page);

		const switcher = page.getByRole("banner").getByRole("link", { name: LOCALE_NATIVE_NAMES["zh-TW"] });
		const dialog = page.getByRole("alertdialog", { name: en.recording.leave.title });

		// 第一次：先確認，按留下後網址不變、錄影繼續
		await switcher.click();
		await expect(dialog).toBeVisible();
		await dialog.getByRole("button", { name: en.recording.leave.stay }).click();
		await expect(dialog).toBeHidden();
		await expect(page).toHaveURL((url) => url.pathname === "/en/scoreboard" && url.search === "?x=1");
		// 對話框開著時 Radix 會把頁面其餘節點標成 aria-hidden，錄影面板要等關閉後才讀得到
		const timer = recordingRegion(page).getByText(RECORDING_TIMER);
		const timerBefore = await timer.innerText();
		await expect
			.poll(() => timer.innerText(), { message: "按留下後錄影計時應繼續走" })
			.not.toBe(timerBefore);

		// 第二次：確認離開後前往中文版同一路徑，帶上操作時更新過的查詢字串
		await switcher.click();
		await expect(dialog).toBeVisible();
		await dialog.getByRole("button", { name: en.recording.leave.leave }).click();

		await expect
			.poll(
				() => {
					const url = new URL(page.url());
					return { pathname: url.pathname, search: url.search };
				},
				{ message: "確認離開後的落地網址（路徑、查詢字串）" },
			)
			.toEqual({ pathname: "/scoreboard", search: "?x=1" });
		await expect(page.locator("html"), "落地頁的 <html lang>").toHaveAttribute("lang", "zh-Hant");
		// 先正面確認中文計分板已渲染，下面兩條「不是 404」才不會在畫面還沒換好時空洞通過
		await expect(
			page.getByRole("button", { name: zh.scoreboard.focus.enter }),
			"落地頁應為中文計分板",
		).toBeVisible();
		await expect(page.getByText(en.notFound.title, { exact: true }), "不應是英文 404 頁").toHaveCount(0);
		await expect(page.getByText(zh.notFound.title, { exact: true }), "不應是中文 404 頁").toHaveCount(0);
	});
});
