import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";

// 英文錄影懸浮框的版面與字幕檔。
// 只在 recording project 執行：需要它的假攝影機旗標與相機權限。

const QUALITY_KEY = "scoreboard:recording-quality:v1";

function recordingRegion(page: Page): Locator {
	return page.getByRole("region", { name: en.recording.panel.region });
}

async function openRecording(page: Page): Promise<void> {
	await page.getByRole("button", { name: en.recording.entry.label }).click();
	const video = recordingRegion(page).locator("video");
	await expect(video).toBeVisible();
	// 預覽確實拿到假攝影機的影像，而不只是元素存在
	await expect
		.poll(() => video.evaluate((element) => (element as HTMLVideoElement).videoWidth))
		.toBeGreaterThan(0);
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

// 移除 Web Share，讓「下載字幕檔」固定走下載路徑
async function removeWebShare(page: Page): Promise<void> {
	await page.addInitScript(() => {
		const proto = Navigator.prototype as unknown as Record<string, unknown>;
		delete proto.canShare;
		delete proto.share;
	});
}

test.describe("英文錄影", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/en");
		await page.evaluate(() => {
			window.localStorage.clear();
		});
	});

	test("英文錄影懸浮框在直向與橫向皆完整可見、不遮住贏球鈕且文字不溢出", async ({ page }) => {
		const viewports = [
			{ width: 1280, height: 720 },
			{ width: 390, height: 844 },
		];
		const scenarios = [
			{ name: "一般模式 720p", focus: false, quality: null },
			{ name: "專注模式 720p", focus: true, quality: null },
			{ name: "一般模式 1080p", focus: false, quality: "1080p" },
			{ name: "專注模式 1080p", focus: true, quality: "1080p" },
		];

		for (const vp of viewports) {
			for (const scenario of scenarios) {
				const tag = `${vp.width}x${vp.height} ${scenario.name}`;
				await page.evaluate(() => window.localStorage.clear());
				await page.setViewportSize(vp);
				await page.goto("/en/scoreboard");
				if (scenario.quality) {
					// 畫質偏好在開啟懸浮框時讀取，所以寫入後重新載入再開啟
					await page.evaluate(
						([key, quality]) => window.localStorage.setItem(key, quality),
						[QUALITY_KEY, scenario.quality],
					);
					await page.goto("/en/scoreboard");
				}
				if (scenario.focus) {
					await page.getByRole("button", { name: en.scoreboard.focus.enter }).click();
					await expect(page.getByRole("button", { name: en.scoreboard.focus.exit })).toBeVisible();
				}
				await openRecording(page);

				const region = recordingRegion(page);
				const regionBox = await region.boundingBox();
				expect(regionBox, `${tag} 懸浮框應可見`).not.toBeNull();
				if (!regionBox) continue;

				expect(regionBox.x, tag).toBeGreaterThanOrEqual(0);
				expect(regionBox.y, tag).toBeGreaterThanOrEqual(0);
				expect(regionBox.x + regionBox.width, tag).toBeLessThanOrEqual(vp.width);
				expect(regionBox.y + regionBox.height, tag).toBeLessThanOrEqual(vp.height);

				for (const name of [/^Rally to Us/, /^Rally to Them/]) {
					const buttonBox = await page.getByRole("button", { name }).boundingBox();
					expect(buttonBox, `${tag} 贏球鈕應可見`).not.toBeNull();
					if (buttonBox) {
						expect(
							intersects(regionBox, buttonBox),
							`${tag} 懸浮框不應遮住 ${String(name)}`,
						).toBe(false);
					}
				}

				// 外層的 z-index 才決定對 body 層級的疊放，MUST 低於對話框的 z-[130]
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
				expect(zIndex, tag).toBeLessThan(50);

				// 英文文案較長，文字元素與按鈕都不得水平溢出自己的容器
				const overflowing = await region.evaluate((element) =>
					Array.from(element.querySelectorAll<HTMLElement>("p, button, [role=combobox]"))
						.filter((node) => node.scrollWidth > node.clientWidth + 1)
						.map((node) => `${node.tagName} ${(node.textContent ?? "").trim().slice(0, 40)}`),
				);
				expect(overflowing, `${tag} 不應有水平溢出的元素`).toEqual([]);

				if (scenario.focus) {
					await page.getByRole("button", { name: en.scoreboard.focus.exit }).click();
					await expect(page.getByRole("button", { name: en.scoreboard.focus.enter })).toBeVisible();
				}
			}
		}
	});

	test("英文錄影停止後下載的字幕檔為英文", async ({ page }) => {
		await removeWebShare(page);
		await page.goto("/en/scoreboard");
		await openRecording(page);

		const region = recordingRegion(page);
		await region.getByRole("button", { name: en.recording.panel.start }).click();
		// 以計時前進作為錄影確實進行的訊號，不使用固定等待
		await expect(region.getByText(/Recording 00:0[1-9] \//)).toBeVisible();

		await page.getByRole("button", { name: /^Rally to Us/ }).click();
		await expect(page.getByLabel(/^Us: 1 point/)).toBeVisible();

		await region.getByRole("button", { name: en.recording.panel.stop }).click();

		const [srtDownload] = await Promise.all([
			page.waitForEvent("download"),
			region.getByRole("button", { name: en.recording.result.downloadSrt }).click(),
		]);
		expect(srtDownload.suggestedFilename()).toMatch(/^pickleball-\d{8}-\d{4}\.srt$/);

		const srt = await readFile(await srtDownload.path(), "utf-8");
		expect(srt).toContain("Us 1 : 0 Them");
		expect(srt).not.toMatch(CJK_PATTERN);
	});

	test("英文語系開啟影片顯示比分後懸浮框不溢出", async ({ page }) => {
		// 專注模式的 360×660 不關閉「建議橫向」提示列，與實際使用情境一致
		const scenarios = [
			{ width: 1280, height: 720, focus: false },
			{ width: 390, height: 844, focus: false },
			{ width: 360, height: 660, focus: true },
		];
		for (const scenario of scenarios) {
			const tag = `${scenario.width}x${scenario.height}${scenario.focus ? " 專注模式" : ""}`;
			await page.evaluate(() => window.localStorage.clear());
			await page.setViewportSize({ width: scenario.width, height: scenario.height });
			await page.goto("/en/scoreboard");
			if (scenario.focus) {
				await page.getByRole("button", { name: en.scoreboard.focus.enter }).click();
				await expect(page.getByRole("button", { name: en.scoreboard.focus.exit })).toBeVisible();
			}
			await openRecording(page);

			const region = recordingRegion(page);
			const toggle = region.getByRole("switch", { name: en.recording.overlay.toggleLabel });
			await toggle.click();
			await expect(toggle).toHaveAttribute("aria-checked", "true");

			// 開關與畫質群組在同一列：開關的垂直中心落在 radiogroup 的上下緣之間
			const switchBox = await toggle.boundingBox();
			const groupBox = await region
				.getByRole("radiogroup", { name: en.recording.quality.label })
				.boundingBox();
			expect(switchBox, `${tag} 開關應可見`).not.toBeNull();
			expect(groupBox, `${tag} 畫質群組應可見`).not.toBeNull();
			if (switchBox && groupBox) {
				const centerY = switchBox.y + switchBox.height / 2;
				expect(centerY, `${tag} 開關應與畫質同列`).toBeGreaterThanOrEqual(groupBox.y);
				expect(centerY, `${tag} 開關應與畫質同列`).toBeLessThanOrEqual(groupBox.y + groupBox.height);
			}

			const regionBox = await region.boundingBox();
			expect(regionBox, `${tag} 懸浮框應可見`).not.toBeNull();
			// 日後拿掉換行時開關可能凸出懸浮框，垂直中心仍會同列，所以另查右緣
			if (switchBox && regionBox) {
				expect(switchBox.x + switchBox.width, `${tag} 開關不應凸出懸浮框`).toBeLessThanOrEqual(
					regionBox.x + regionBox.width,
				);
			}
			if (regionBox) {
				expect(regionBox.x, tag).toBeGreaterThanOrEqual(0);
				expect(regionBox.y, tag).toBeGreaterThanOrEqual(0);
				expect(regionBox.x + regionBox.width, tag).toBeLessThanOrEqual(scenario.width);
				expect(regionBox.y + regionBox.height, tag).toBeLessThanOrEqual(scenario.height);
				for (const name of [/^Rally to Us/, /^Rally to Them/]) {
					const buttonBox = await page.getByRole("button", { name }).boundingBox();
					expect(buttonBox, `${tag} 贏球鈕應可見`).not.toBeNull();
					if (buttonBox) {
						expect(
							intersects(regionBox, buttonBox),
							`${tag} 懸浮框不應遮住 ${String(name)}`,
						).toBe(false);
					}
				}
			}

			// 英文文案較長，文字元素與按鈕都不得水平溢出自己的容器
			const overflowing = await region.evaluate((element) =>
				Array.from(element.querySelectorAll<HTMLElement>("p, button, [role=combobox]"))
					.filter((node) => node.scrollWidth > node.clientWidth + 1)
					.map((node) => `${node.tagName} ${(node.textContent ?? "").trim().slice(0, 40)}`),
			);
			expect(overflowing, `${tag} 不應有水平溢出的元素`).toEqual([]);

			if (scenario.focus) {
				await page.getByRole("button", { name: en.scoreboard.focus.exit }).click();
				await expect(page.getByRole("button", { name: en.scoreboard.focus.enter })).toBeVisible();
			}
		}
	});
});
