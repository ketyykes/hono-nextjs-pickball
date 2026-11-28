import { readFile, stat } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import type { Download, Locator, Page } from "@playwright/test";

// /scoreboard 錄影功能的 E2E 驗收。
// 只在 recording project 執行：該 project 帶有 Chromium 專屬的假攝影機旗標與相機權限，
// 其他瀏覽器不認得這些旗標，不能混進一般的 project。
//
// 假攝影機能不能錄出 mp4 取決於 Chromium 版本，所以影片副檔名接受 mp4 或 webm，
// 只驗證影片與字幕檔名一致、影片大小大於 0。

// 已知的 dev-only 噪音，不視為本測試的失敗（沿用其他 E2E 檔的既有記憶）。
const KNOWN_DEV_ONLY_NOISE = /ChunkLoadError.*(hmr-client|global-error)/;

function trackConsoleIssues(page: Page): string[] {
	const issues: string[] = [];
	page.on("console", (msg) => {
		if (msg.type() === "error" || msg.type() === "warning") {
			issues.push(`[console.${msg.type()}] ${msg.text()}`);
		}
	});
	page.on("pageerror", (error) => {
		if (KNOWN_DEV_ONLY_NOISE.test(error.message)) return;
		issues.push(`[pageerror] ${error.message}`);
	});
	return issues;
}

// 移除 Web Share：桌面 Chrome 在部分平台會自行支援分享檔案，
// 為了讓「存影片」固定走下載路徑，MUST 在頁面任何 script 執行前刪除。
// 這兩個屬性定義在 Navigator.prototype 上，刪除後 `"canShare" in navigator` 為 false。
async function removeWebShare(page: Page): Promise<void> {
	await page.addInitScript(() => {
		const proto = Navigator.prototype as unknown as Record<string, unknown>;
		delete proto.canShare;
		delete proto.share;
	});
}

// 「錄影中 mm:ss／mm:ss」；預覽提示「錄影中請勿切換 App…」不含計時，不會被誤比中
const RECORDING_TIMER = /錄影中 \d{2}:\d{2}／\d{2}:\d{2}/;

function recordingRegion(page: Page): Locator {
	return page.getByRole("region", { name: "錄影" });
}

async function openRecording(page: Page): Promise<void> {
	await page.getByRole("button", { name: "開啟錄影" }).click();
	const video = recordingRegion(page).locator("video");
	await expect(video).toBeVisible();
	// 預覽確實拿到假攝影機的影像，而不只是元素存在
	await expect
		.poll(() => video.evaluate((element) => (element as HTMLVideoElement).videoWidth))
		.toBeGreaterThan(0);
}

// 以「錄影中 00:0N／」出現作為錄影確實累積時間的訊號，不使用固定等待。
async function startRecording(page: Page): Promise<void> {
	await openRecording(page);
	await recordingRegion(page).getByRole("button", { name: "開始錄影" }).click();
	await expect(recordingRegion(page).getByText(/錄影中 00:0[1-9]／/)).toBeVisible();
}

async function readDownload(download: Download): Promise<{ text: string; size: number }> {
	const filePath = await download.path();
	const size = (await stat(filePath)).size;
	const text = await readFile(filePath, "utf-8");
	return { text, size };
}

function intersects(
	a: { x: number; y: number; width: number; height: number },
	b: { x: number; y: number; width: number; height: number },
): boolean {
	return !(
		a.x + a.width <= b.x ||
		b.x + b.width <= a.x ||
		a.y + a.height <= b.y ||
		b.y + b.height <= a.y
	);
}

test.describe("/scoreboard 錄影", () => {
	test.beforeEach(async ({ page }) => {
		// 先到任一同 origin 的頁面，才能操作 localStorage（避免 about:blank）
		await page.goto("/");
		await page.evaluate(() => {
			window.localStorage.clear();
		});
	});

	test("一般模式與專注模式都能由 ActionBar 開啟錄影懸浮框", async ({ page }) => {
		const consoleIssues = trackConsoleIssues(page);
		await page.goto("/scoreboard");

		const openButton = page.getByRole("button", { name: "開啟錄影" });
		await openRecording(page);
		await expect(openButton).toHaveAttribute("aria-expanded", "true");

		await recordingRegion(page).getByRole("button", { name: "關閉相機" }).click();
		await expect(recordingRegion(page)).toBeHidden();
		await expect(openButton).toHaveAttribute("aria-expanded", "false");

		await page.getByRole("button", { name: "進入專注模式" }).click();
		await expect(page.getByRole("button", { name: "退出專注模式" })).toBeVisible();

		await openRecording(page);
		await expect(openButton).toHaveAttribute("aria-expanded", "true");

		expect(
			consoleIssues,
			`不應有 console error/warning：\n${consoleIssues.join("\n")}`,
		).toEqual([]);
	});

	test("開啟錄影後懸浮框預設不遮住兩顆贏這球按鈕", async ({ page }) => {
		const viewports = [
			{ width: 1280, height: 720 },
			{ width: 390, height: 844 },
		];
		// 預設位置要在各種開啟條件下都不遮住贏球鈕：專注模式（沒有設定列、ActionBar 變浮動膠囊）
		// 與 1080p（預覽多一段檔案大小提示，懸浮框更高）都曾讓直向的版位出問題
		const scenarios = [
			{ name: "一般模式 720p", focus: false, quality: null },
			{ name: "專注模式 720p", focus: true, quality: null },
			{ name: "一般模式 1080p", focus: false, quality: "1080p" },
			{ name: "專注模式 1080p", focus: true, quality: "1080p" },
		];
		for (const vp of viewports) {
			for (const scenario of scenarios) {
				await page.evaluate(() => window.localStorage.clear());
				const tag = `${vp.width}x${vp.height} ${scenario.name}`;
				await page.setViewportSize(vp);
				await page.goto("/scoreboard");
				if (scenario.quality) {
					// 畫質偏好在開啟懸浮框時讀取，所以寫入後重新載入再開啟
					await page.evaluate((quality) => {
						window.localStorage.setItem("scoreboard:recording-quality:v1", quality);
					}, scenario.quality);
					await page.goto("/scoreboard");
				}
				if (scenario.focus) {
					await page.getByRole("button", { name: "進入專注模式" }).click();
					await expect(page.getByRole("button", { name: "退出專注模式" })).toBeVisible();
				}
				await openRecording(page);

				const region = recordingRegion(page);
				const regionBox = await region.boundingBox();
				expect(regionBox, `${tag} 懸浮框應可見`).not.toBeNull();
				if (!regionBox) continue;

				// 完整在視窗內
				expect(regionBox.x).toBeGreaterThanOrEqual(0);
				expect(regionBox.y).toBeGreaterThanOrEqual(0);
				expect(regionBox.x + regionBox.width).toBeLessThanOrEqual(vp.width);
				expect(regionBox.y + regionBox.height).toBeLessThanOrEqual(vp.height);

				// 與兩顆贏這球按鈕皆不相交
				for (const name of [/^我方贏這一球/, /^對方贏這一球/]) {
					const buttonBox = await page.getByRole("button", { name }).boundingBox();
					expect(buttonBox, `${tag} 贏球鈕應可見`).not.toBeNull();
					if (buttonBox) {
						expect(
							intersects(regionBox, buttonBox),
							`${tag} 懸浮框不應遮住 ${String(name)}`,
						).toBe(false);
					}
				}

				// 走到根取最外層非 auto 的 z-index（外層的值才決定對 body 層級的疊放），
				// MUST 低於對話框的 z-50
				const zIndex = await region.evaluate((element) => {
					let outermost = 0;
					let node: HTMLElement | null = element as HTMLElement;
					while (node) {
						const value = getComputedStyle(node).zIndex;
						if (value !== "auto") outermost = Number(value);
						node = node.parentElement;
					}
					return outermost;
				});
				expect(zIndex).toBeLessThan(50);

				if (scenario.focus) {
					// 專注模式會附帶全螢幕，不退出就無法在下一輪調整視窗大小
					await page.getByRole("button", { name: "退出專注模式" }).click();
					await expect(page.getByRole("button", { name: "進入專注模式" })).toBeVisible();
				}
			}
		}
	});

	test("懸浮框可拖曳、收合，且不會被拖出畫面", async ({ page }) => {
		await page.goto("/scoreboard");
		await openRecording(page);

		const viewport = page.viewportSize();
		expect(viewport).not.toBeNull();
		if (!viewport) return;

		const region = recordingRegion(page);
		const video = region.locator("video");

		async function expectRegionInsideViewport(label: string): Promise<{ x: number; y: number }> {
			const box = await region.boundingBox();
			expect(box, `${label} 懸浮框應可見`).not.toBeNull();
			if (!box) return { x: 0, y: 0 };
			expect(box.x, label).toBeGreaterThanOrEqual(0);
			expect(box.y, label).toBeGreaterThanOrEqual(0);
			expect(box.x + box.width, label).toBeLessThanOrEqual(viewport!.width);
			expect(box.y + box.height, label).toBeLessThanOrEqual(viewport!.height);
			return { x: box.x, y: box.y };
		}

		// 從預覽影像中心抓取：框的圓角與固定在上方的 navbar 都不會吃掉這個點。
		// 放開的位置一律在視窗內；拖兩次（先往左、再往右下）讓兩側邊界都被限制，
		// 且不論預設位置在哪都一定會移動。
		async function dragVideoTo(target: { x: number; y: number }): Promise<void> {
			const videoBox = await video.boundingBox();
			expect(videoBox).not.toBeNull();
			if (!videoBox) return;
			await page.mouse.move(
				videoBox.x + videoBox.width / 2,
				videoBox.y + videoBox.height / 2,
			);
			await page.mouse.down();
			await page.mouse.move(target.x, target.y, { steps: 10 });
			await page.mouse.up();
		}

		await dragVideoTo({ x: 1, y: viewport.height / 2 });
		const afterLeft = await expectRegionInsideViewport("往左拖曳後");

		await dragVideoTo({ x: viewport.width - 1, y: viewport.height - 1 });
		const afterRight = await expectRegionInsideViewport("往右下拖曳後");

		expect(afterRight.x).not.toBe(afterLeft.x);

		await region.getByRole("button", { name: "收合錄影視窗" }).click();
		await expect(region.locator("video")).toBeHidden();

		await region.getByRole("button", { name: "展開錄影視窗" }).click();
		await expect(region.locator("video")).toBeVisible();
	});

	test("錄影、計分、停止後可下載影片與 SRT 字幕且字幕依序記錄比分", async ({ page }) => {
		const consoleIssues = trackConsoleIssues(page);
		await removeWebShare(page);
		await page.goto("/scoreboard");
		await startRecording(page);

		const usButton = page.getByRole("button", { name: /^我方贏這一球/ });
		await usButton.click();
		await expect(page.getByLabel(/我方目前 1 分/)).toBeVisible();
		await usButton.click();
		await expect(page.getByLabel(/我方目前 2 分/)).toBeVisible();

		const region = recordingRegion(page);
		await region.getByRole("button", { name: "停止錄影" }).click();

		const [videoDownload] = await Promise.all([
			page.waitForEvent("download"),
			region.getByRole("button", { name: "存影片" }).click(),
		]);
		await expect(region.getByText("影片已存檔")).toBeVisible();

		const [srtDownload] = await Promise.all([
			page.waitForEvent("download"),
			region.getByRole("button", { name: "下載字幕檔（SRT）" }).click(),
		]);

		const videoName = videoDownload.suggestedFilename();
		const srtName = srtDownload.suggestedFilename();
		expect(videoName).toMatch(/^pickleball-\d{8}-\d{4}\.(mp4|webm)$/);
		expect(srtName).toMatch(/^pickleball-\d{8}-\d{4}\.srt$/);
		expect(videoName.replace(/\.(mp4|webm)$/, "")).toBe(srtName.replace(/\.srt$/, ""));

		const videoPath = await videoDownload.path();
		expect((await stat(videoPath)).size).toBeGreaterThan(0);

		const { text: srt } = await readDownload(srtDownload);
		const first = srt.indexOf("我方 0 : 0 對方");
		const second = srt.indexOf("我方 1 : 0 對方");
		const third = srt.indexOf("我方 2 : 0 對方");
		expect(first).toBeGreaterThanOrEqual(0);
		expect(second).toBeGreaterThan(first);
		expect(third).toBeGreaterThan(second);

		expect(
			consoleIssues,
			`不應有 console error/warning：\n${consoleIssues.join("\n")}`,
		).toEqual([]);
	});

	test("錄影中點站內連結會先確認，選擇留在此頁則繼續錄影", async ({ page }) => {
		await page.goto("/scoreboard");
		await startRecording(page);

		await page.getByRole("link", { name: "測驗" }).click();
		const alert = page.getByRole("alertdialog", { name: "錄影尚未存檔" });
		await expect(alert).toBeVisible();

		await alert.getByRole("button", { name: "留在此頁" }).click();
		await expect(alert).toBeHidden();
		await expect(page).toHaveURL(/\/scoreboard$/);
		// 計時再前進一次，確認錄影真的還在進行
		await expect(recordingRegion(page).getByText(/錄影中 00:0[3-9]／/)).toBeVisible();
	});

	test("錄影中確認離開後回到計分板仍可存檔", async ({ page }) => {
		await removeWebShare(page);
		await page.goto("/scoreboard");
		await startRecording(page);

		await page.getByRole("link", { name: "測驗" }).click();
		const alert = page.getByRole("alertdialog", { name: "錄影尚未存檔" });
		await alert.getByRole("button", { name: "仍要離開" }).click();
		await expect(page).toHaveURL(/\/quiz$/);

		await page.getByRole("link", { name: "計分板" }).click();
		await expect(page).toHaveURL(/\/scoreboard$/);

		const region = recordingRegion(page);
		await expect(
			region.getByText("離開計分板時錄影已自動停止，已錄到的部分仍可存檔"),
		).toBeVisible();

		const [download] = await Promise.all([
			page.waitForEvent("download"),
			region.getByRole("button", { name: "存影片" }).click(),
		]);
		expect((await stat(await download.path())).size).toBeGreaterThan(0);
	});

	test("錄影中關閉分頁會觸發 beforeunload 確認", async ({ page }) => {
		await page.goto("/scoreboard");
		await startRecording(page);

		// 監聽 MUST 在關閉分頁前建立；dismiss 代表使用者選擇留在頁面
		const dialogPromise = page.waitForEvent("dialog");
		await page.close({ runBeforeUnload: true });
		const dialog = await dialogPromise;
		expect(dialog.type()).toBe("beforeunload");
		await dialog.dismiss();

		await expect(recordingRegion(page).getByText(RECORDING_TIMER)).toBeVisible();
		expect(page.isClosed()).toBe(false);
	});

	test("比賽結束時錄影不自動停止，可由對話框停止錄影並存檔", async ({ page }) => {
		await page.goto("/scoreboard");
		await startRecording(page);

		const usButton = page.getByRole("button", { name: /^我方贏這一球/ });
		for (let i = 0; i < 11; i++) {
			await usButton.click();
		}

		const dialog = page.getByRole("dialog", { name: /我方獲勝/ });
		await expect(dialog).toBeVisible();
		await expect(dialog.getByText("錄影仍在進行中")).toBeVisible();
		// 對話框開啟時其他區域會被標為 aria-hidden，role 查詢找不到懸浮框，改用屬性選擇器
		await expect(page.locator('[aria-label="錄影"]').getByText(RECORDING_TIMER)).toBeVisible();

		await dialog.getByRole("button", { name: "停止錄影並存檔" }).click();
		await expect(dialog).toBeHidden();
		await expect(recordingRegion(page).getByRole("button", { name: "存影片" })).toBeVisible();
	});
});
