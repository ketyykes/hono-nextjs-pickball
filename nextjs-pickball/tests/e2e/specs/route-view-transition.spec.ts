import { test, expect } from "@playwright/test";

import zhTw from "@/messages/zh-TW.json";
import {
	beginAttempt,
	clearRecords,
	countRecords,
	enterTourViaCta,
	expectTransition,
	installViewTransitionProbe,
	runWithRetries,
} from "../helpers/view-transition-probe";

// 換頁過場的端對端驗收：方向、reduced motion、上一頁不播放。
// 量測方式與重試規則見 helpers/view-transition-probe.ts；不使用 waitForTimeout。

const TOUR_URL = /\/tour$/;
const HOME_URL = /\/$/;

test.describe("換頁過場", () => {
	// 最多三次嘗試，每次都含整頁載入與 hydration 等待；預設 30 秒會在判定前先逾時
	test.describe.configure({ timeout: 90_000 });

	test.beforeEach(async ({ page }) => {
		await installViewTransitionProbe(page);
	});

	test("首頁 CTA 進入 /tour 播放前進過場", async ({ page }) => {
		await runWithRetries(async () => {
			await beginAttempt(page, "/");
			await page.getByRole("link", { name: zhTw.home.tourCta }).click();
			await expect(page).toHaveURL(TOUR_URL);
			await expect(page.locator('[data-stage-id="court-size"]')).toBeVisible();
			await expectTransition(page, "nav-forward");
		});
	});

	test("跳過按鈕回到首頁播放返回過場", async ({ page }) => {
		await runWithRetries(async () => {
			await beginAttempt(page, "/");
			await enterTourViaCta(page, zhTw.home.tourCta, TOUR_URL);
			await page.getByRole("button", { name: zhTw.tour.skip }).click();
			await expect(page).toHaveURL(/\/#court$/);
			await expect(page.locator("#court")).toBeVisible();
			await expectTransition(page, "nav-back");
		});
	});

	test("ClosingStage 返回按鈕回到首頁播放返回過場", async ({ page }) => {
		await runWithRetries(async () => {
			await beginAttempt(page, "/");
			await enterTourViaCta(page, zhTw.home.tourCta, TOUR_URL);

			await page.locator("main").evaluate((element) => {
				element.scrollTo({ top: element.scrollHeight, behavior: "instant" as ScrollBehavior });
			});
			const backButton = page.getByRole("button", { name: zhTw.tour.backToGuide });
			await expect(backButton).toBeVisible();
			// 按鈕與它的祖先都淡入完成（opacity 為 1）後才點擊，避免點到還在淡入的元素
			await expect
				.poll(() =>
					backButton.evaluate((element) => {
						for (let node: Element | null = element; node; node = node.parentElement) {
							if (Number(getComputedStyle(node).opacity) < 1) return false;
						}
						return true;
					}),
				)
				.toBe(true);

			await clearRecords(page);
			await backButton.click();
			await expect(page).toHaveURL(HOME_URL);
			await expect(page.getByRole("link", { name: zhTw.home.tourCta })).toBeVisible();
			await expectTransition(page, "nav-back");
		});
	});

	test("導覽列的計分板與首頁連結播放對應方向的過場", async ({ page }) => {
		await runWithRetries(async () => {
			await beginAttempt(page, "/");
			const navLinks = page.locator("header nav");

			await navLinks.getByRole("link", { name: zhTw.navbar.links.scoreboard, exact: true }).click();
			await expect(page).toHaveURL(/\/scoreboard$/);
			await expect(page.getByText(zhTw.scoreboard.teams.us, { exact: true })).toBeVisible();
			await expectTransition(page, "nav-forward");

			await clearRecords(page);
			await navLinks.getByRole("link", { name: zhTw.navbar.links.home, exact: true }).click();
			await expect(page).toHaveURL(HOME_URL);
			await expect(page.getByRole("link", { name: zhTw.home.tourCta })).toBeVisible();
			await expectTransition(page, "nav-back");
		});
	});

	// regression guard：沒有 transition type 的導覽（瀏覽器上一頁）在修正前後都不該啟動過場，
	// 因此單次判定、不重試
	test("瀏覽器上一頁不播放過場", async ({ page }) => {
		await beginAttempt(page, "/");
		await enterTourViaCta(page, zhTw.home.tourCta, TOUR_URL);

		// 旗標只存在於目前文件；整頁重載會讓它消失，用來確認這是同文件導覽而不是重新載入
		await page.evaluate(() => {
			(window as unknown as { __sameDocument?: boolean }).__sameDocument = true;
		});
		await page.goBack();
		await expect(page).toHaveURL(HOME_URL);
		await expect(page.getByRole("link", { name: zhTw.home.tourCta })).toBeVisible();
		expect(
			await page.evaluate(() => (window as unknown as { __sameDocument?: boolean }).__sameDocument === true),
			"上一頁應為同文件導覽，不是整頁重載",
		).toBe(true);
		expect(await countRecords(page), "上一頁不應啟動 view transition").toBe(0);
	});

	test("reduced motion 下換頁過場時長為 0", async ({ browser }) => {
		const context = await browser.newContext({ reducedMotion: "reduce" });
		try {
			const page = await context.newPage();
			await installViewTransitionProbe(page);
			await runWithRetries(async () => {
				await beginAttempt(page, "/");
				await page.getByRole("link", { name: zhTw.home.tourCta }).click();
				await expect(page).toHaveURL(TOUR_URL);
				await expect(page.locator('[data-stage-id="court-size"]')).toBeVisible();
				await expectTransition(page, "nav-forward", { zeroDuration: true });
			});
		} finally {
			await context.close();
		}
	});
});
