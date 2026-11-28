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
async function removeWebShare(page: Page): Promise<void> {
	await page.addInitScript(() => {
		const nav = navigator as unknown as Record<string, unknown>;
		delete nav.canShare;
		delete nav.share;
		Object.defineProperty(Navigator.prototype, "canShare", {
			value: undefined,
			configurable: true,
		});
		Object.defineProperty(Navigator.prototype, "share", {
			value: undefined,
			configurable: true,
		});
	});
}

function recordingRegion(page: Page): Locator {
	return page.getByRole("region", { name: "錄影" });
}

async function openRecording(page: Page): Promise<void> {
	await page.getByRole("button", { name: "開啟錄影" }).click();
	await expect(recordingRegion(page).locator("video")).toBeVisible();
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
		for (const vp of viewports) {
			await page.setViewportSize(vp);
			await page.goto("/scoreboard");
			await openRecording(page);

			const region = recordingRegion(page);
			const regionBox = await region.boundingBox();
			expect(regionBox, `${vp.width}x${vp.height} 懸浮框應可見`).not.toBeNull();
			if (!regionBox) continue;

			// 完整在視窗內
			expect(regionBox.x).toBeGreaterThanOrEqual(0);
			expect(regionBox.y).toBeGreaterThanOrEqual(0);
			expect(regionBox.x + regionBox.width).toBeLessThanOrEqual(vp.width);
			expect(regionBox.y + regionBox.height).toBeLessThanOrEqual(vp.height);

			// 與兩顆贏這球按鈕皆不相交
			for (const name of [/^我方贏這一球/, /^對方贏這一球/]) {
				const buttonBox = await page.getByRole("button", { name }).boundingBox();
				expect(buttonBox, `${vp.width}x${vp.height} 贏球鈕應可見`).not.toBeNull();
				if (buttonBox) {
					expect(
						intersects(regionBox, buttonBox),
						`${vp.width}x${vp.height} 懸浮框不應遮住 ${String(name)}`,
					).toBe(false);
				}
			}

			// z-index 取自懸浮框或其最近一個設有 z-index 的祖先，MUST 低於對話框的 z-50
			const zIndex = await region.evaluate((element) => {
				let node: HTMLElement | null = element as HTMLElement;
				while (node) {
					const value = getComputedStyle(node).zIndex;
					if (value !== "auto") return Number(value);
					node = node.parentElement;
				}
				return 0;
			});
			expect(zIndex).toBeLessThan(50);
		}
	});

	test("懸浮框可拖曳、收合，且不會被拖出畫面", async ({ page }) => {
		await page.goto("/scoreboard");
		await openRecording(page);

		const viewport = page.viewportSize();
		expect(viewport).not.toBeNull();
		if (!viewport) return;

		const region = recordingRegion(page);
		const before = await region.boundingBox();
		expect(before).not.toBeNull();
		if (!before) return;

		// 從懸浮框左上角內側的邊緣抓取（避開按鈕與影像），拖到視窗外
		await page.mouse.move(before.x + 3, before.y + 3);
		await page.mouse.down();
		await page.mouse.move(viewport.width + 300, viewport.height + 300, { steps: 10 });
		await page.mouse.up();

		const after = await region.boundingBox();
		expect(after).not.toBeNull();
		if (after) {
			expect(after.x).toBeGreaterThanOrEqual(0);
			expect(after.y).toBeGreaterThanOrEqual(0);
			expect(after.x + after.width).toBeLessThanOrEqual(viewport.width);
			expect(after.y + after.height).toBeLessThanOrEqual(viewport.height);
			// 確實有被拖動，而不是原地不動就通過
			expect(after.x !== before.x || after.y !== before.y).toBe(true);
		}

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
		await expect(recordingRegion(page).getByText(/錄影中/)).toBeVisible();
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

		// dialog 監聽 MUST 在關閉分頁前註冊；dismiss 代表使用者選擇留在頁面
		const dialogType = new Promise<string>((resolve) => {
			page.once("dialog", async (dialog) => {
				resolve(dialog.type());
				await dialog.dismiss();
			});
		});

		await page.close({ runBeforeUnload: true });
		expect(await dialogType).toBe("beforeunload");

		await expect(recordingRegion(page).getByText(/錄影中/)).toBeVisible();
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
		await expect(page.locator('[aria-label="錄影"]').getByText(/錄影中/)).toBeVisible();

		await dialog.getByRole("button", { name: "停止錄影並存檔" }).click();
		await expect(dialog).toBeHidden();
		await expect(recordingRegion(page).getByRole("button", { name: "存影片" })).toBeVisible();
	});
});
