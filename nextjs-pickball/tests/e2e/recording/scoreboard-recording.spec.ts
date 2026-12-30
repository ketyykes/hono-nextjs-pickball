import { readFile, stat } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import type { Download, Locator, Page } from "@playwright/test";

import { overlayBarBox } from "@/lib/scoreboard/recording/score-overlay";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";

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

// 支援分享檔案、但讀不到影片的手機瀏覽器。Safari 27 讀取超過 100 MiB 的檔案時就是這個錯誤；
// 假攝影機只能用 Chromium，也錄不出那麼大的檔案，所以直接以同樣的錯誤拒絕。
async function rejectShareAsUnreadable(page: Page): Promise<void> {
	await page.addInitScript(() => {
		const reject = () =>
			Promise.reject(new DOMException("Abort due to error while reading files.", "AbortError"));
		Object.defineProperties(Navigator.prototype, {
			canShare: { configurable: true, value: () => true },
			share: { configurable: true, value: reject },
		});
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

// 比分條的像素取樣：假攝影機畫面上方中央為亮色背景，比分條底色為近黑的半透明色，
// 所以比分條最上緣內的點會比條下方同一水平位置的點暗。只比較相對差異，不寫死顏色值。
const OVERLAY_CONTRAST_THRESHOLD = 40;

const OVERLAY_SWITCH_NAME = zhTW.recording.overlay.toggleLabel;
const QUALITY_KEY = "scoreboard:recording-quality:v1";
const DOWNLOADED_VIDEO_ID = "downloaded-video-probe";

function overlaySwitch(page: Page): Locator {
	return recordingRegion(page).getByRole("switch", { name: OVERLAY_SWITCH_NAME });
}

// 回傳比分條內（最上緣）與比分條下方兩點的綠色通道；影像尚未就緒（尺寸為 0 或中途改變）回傳 null。
// 取樣點由 overlayBarBox 依影像尺寸計算，不在測試裡重抄版面常數。
interface BarSample {
	inside: number;
	below: number;
}

async function sampleBar(video: Locator): Promise<BarSample | null> {
	const size = await video.evaluate((element) => {
		const media = element as HTMLVideoElement;
		return { width: media.videoWidth, height: media.videoHeight };
	});
	if (size.width === 0 || size.height === 0) return null;

	const box = overlayBarBox(size);
	const point = {
		width: size.width,
		height: size.height,
		x: Math.floor(box.centerX),
		insideY: box.top + 3,
		belowY: box.top + box.height * 2,
	};
	return video.evaluate((element, target) => {
		const media = element as HTMLVideoElement;
		if (media.videoWidth !== target.width || media.videoHeight !== target.height) return null;
		const canvas = document.createElement("canvas");
		canvas.width = target.width;
		canvas.height = target.height;
		// 連續讀兩個點，不加 willReadFrequently 時 Chromium 會輸出 console 警告而讓測試失敗
		const context = canvas.getContext("2d", { willReadFrequently: true });
		if (!context) return null;
		context.drawImage(media, 0, 0);
		return {
			inside: context.getImageData(target.x, target.insideY, 1, 1).data[1],
			below: context.getImageData(target.x, target.belowY, 1, 1).data[1],
		};
	}, point);
}

// poll 的回傳值會出現在失敗訊息裡，所以直接回傳取樣數值
function describeBar(sample: BarSample | null): string {
	if (sample === null) return "尚無影像";
	return `inside=${sample.inside} below=${sample.below} diff=${sample.below - sample.inside}`;
}

async function expectBarVisible(video: Locator): Promise<void> {
	await expect
		.poll(async () => {
			const sample = await sampleBar(video);
			const visible =
				sample !== null && sample.below - sample.inside > OVERLAY_CONTRAST_THRESHOLD;
			return visible ? "visible" : describeBar(sample);
		})
		.toBe("visible");
}

async function expectBarAbsent(video: Locator): Promise<void> {
	// 切換後有一小段時間 videoWidth 已大於 0、畫到的卻是空白（兩點皆 0）；
	// 所以還要求條下方有真的鏡頭畫面（below 大於門檻），才不會把空白或全黑誤判為「沒有比分條」
	await expect
		.poll(async () => {
			const sample = await sampleBar(video);
			const absent =
				sample !== null &&
				sample.below > OVERLAY_CONTRAST_THRESHOLD &&
				sample.below - sample.inside < OVERLAY_CONTRAST_THRESHOLD;
			return absent ? "absent" : describeBar(sample);
		})
		.toBe("absent");
}

async function enableOverlay(page: Page): Promise<void> {
	const toggle = overlaySwitch(page);
	await toggle.click();
	await expect(toggle).toHaveAttribute("aria-checked", "true");
}

// 把下載的影片檔內容送回頁面，以 <video> 載入後播放，之後即可像預覽一樣取畫格。
// MediaRecorder 產生的檔案 duration 可能是 Infinity，所以不 seek，改用播放讓畫格出現。
async function loadDownloadedVideo(page: Page, download: Download): Promise<Locator> {
	const buffer = await readFile(await download.path());
	const mimeType = download.suggestedFilename().endsWith(".mp4") ? "video/mp4" : "video/webm";
	await page.evaluate(
		async ({ base64, type, id }) => {
			const binary = atob(base64);
			const bytes = new Uint8Array(binary.length);
			for (let index = 0; index < binary.length; index++) {
				bytes[index] = binary.charCodeAt(index);
			}
			const video = document.createElement("video");
			video.id = id;
			video.muted = true;
			video.playsInline = true;
			video.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none";
			const loaded = new Promise<void>((resolve, reject) => {
				video.addEventListener("loadeddata", () => resolve(), { once: true });
				video.addEventListener("error", () => reject(new Error("下載的影片無法由瀏覽器解碼")), {
					once: true,
				});
			});
			video.src = URL.createObjectURL(new Blob([bytes], { type }));
			document.body.append(video);
			await loaded;
			await video.play();
		},
		{ base64: buffer.toString("base64"), type: mimeType, id: DOWNLOADED_VIDEO_ID },
	);
	return page.locator(`#${DOWNLOADED_VIDEO_ID}`);
}

// 開關與畫質群組在同一列：開關的垂直中心落在畫質 radiogroup 的上下緣之間
async function expectSwitchOnQualityRow(page: Page, tag: string): Promise<void> {
	const switchBox = await overlaySwitch(page).boundingBox();
	const groupBox = await recordingRegion(page)
		.getByRole("radiogroup", { name: zhTW.recording.quality.label })
		.boundingBox();
	expect(switchBox, `${tag} 開關應可見`).not.toBeNull();
	expect(groupBox, `${tag} 畫質群組應可見`).not.toBeNull();
	if (!switchBox || !groupBox) return;
	const centerY = switchBox.y + switchBox.height / 2;
	expect(centerY, `${tag} 開關應與畫質同列`).toBeGreaterThanOrEqual(groupBox.y);
	expect(centerY, `${tag} 開關應與畫質同列`).toBeLessThanOrEqual(groupBox.y + groupBox.height);
	// 日後拿掉換行時開關可能凸出懸浮框，垂直中心仍會同列，所以另查右緣
	const regionBox = await recordingRegion(page).boundingBox();
	expect(regionBox, `${tag} 懸浮框應可見`).not.toBeNull();
	if (regionBox) {
		expect(switchBox.x + switchBox.width, `${tag} 開關不應凸出懸浮框`).toBeLessThanOrEqual(
			regionBox.x + regionBox.width,
		);
	}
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
				// MUST 低於對話框的 z-[130]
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

	test("分享讀不到影片時自動下載並說明影片位置", async ({ page }) => {
		const consoleIssues = trackConsoleIssues(page);
		await rejectShareAsUnreadable(page);
		await page.goto("/scoreboard");
		await startRecording(page);
		const region = recordingRegion(page);
		await region.getByRole("button", { name: "停止錄影" }).click();

		const { saveVideo, downloadVideo, downloaded, done } = zhTW.recording.result;
		await expect(region.getByRole("button", { name: saveVideo })).toBeVisible();
		await expect(region.getByRole("button", { name: downloadVideo })).toHaveCount(0);

		for (const name of [saveVideo, downloadVideo]) {
			const [download] = await Promise.all([
				page.waitForEvent("download"),
				region.getByRole("button", { name }).click(),
			]);
			expect(download.suggestedFilename()).toMatch(/^pickleball-\d{8}-\d{4}\.(mp4|webm)$/);
			expect((await stat(await download.path())).size, `${name} 的檔案不應是空的`).toBeGreaterThan(0);
			await expect(region.getByText(downloaded)).toBeVisible();
		}
		await expect(region.getByRole("button", { name: done })).toBeVisible();

		// 照說明去找檔案、再回到計分板時，說明與「下載影片」都還要在
		const { links } = zhTW.navbar;
		await page.getByRole("link", { name: links.quiz }).click();
		await expect(page).toHaveURL(/\/quiz$/);
		await page.getByRole("link", { name: links.scoreboard }).click();
		await expect(page).toHaveURL(/\/scoreboard$/);
		await expect(region.getByText(downloaded)).toBeVisible();
		await expect(region.getByRole("button", { name: downloadVideo })).toBeVisible();

		expect(
			consoleIssues,
			`不應有 console error/warning：\n${consoleIssues.join("\n")}`,
		).toEqual([]);
	});

	test("手機橫放時存檔後的按鈕都不會被導覽列蓋住", async ({ page }) => {
		await rejectShareAsUnreadable(page);
		const viewports = [
			{ width: 740, height: 330 },
			{ width: 667, height: 320 },
		];
		const locales = [
			{ path: "/scoreboard", text: zhTW.recording },
			{ path: "/en/scoreboard", text: en.recording },
		];

		for (const { path, text } of locales) {
			await page.setViewportSize(viewports[0]);
			await page.goto(path);
			const region = page.getByRole("region", { name: text.panel.region });
			await page.getByRole("button", { name: text.entry.label }).click();
			await region.getByRole("button", { name: text.panel.start }).click();
			// 等計時前進再停止：錄影器還沒送出資料時影片是空的，會被當成資料遺失
			await expect(region.getByText(/ 00:0[1-9] ?[／/]/)).toBeVisible();
			await region.getByRole("button", { name: text.panel.stop }).click();
			await region.getByRole("button", { name: text.result.saveVideo }).click();
			await expect(region.getByText(text.result.downloaded)).toBeVisible();

			for (const viewport of viewports) {
				await page.setViewportSize(viewport);
				const navbar = await page.getByRole("banner").boundingBox();
				expect(navbar).not.toBeNull();
				if (!navbar) continue;

				const { saveVideo, downloadVideo, downloadSrt, done, discard } = text.result;
				for (const name of [saveVideo, downloadVideo, downloadSrt, done, discard]) {
					const tag = `${path} ${viewport.width}x${viewport.height} ${name}`;
					const box = await region.getByRole("button", { name }).boundingBox();
					expect(box, `${tag} 應可見`).not.toBeNull();
					if (!box) continue;
					expect(box.y, `${tag} 不應被導覽列蓋住`).toBeGreaterThanOrEqual(navbar.y + navbar.height);
					expect(box.y + box.height, `${tag} 不應超出下緣`).toBeLessThanOrEqual(viewport.height);
					expect(box.x, `${tag} 不應超出左緣`).toBeGreaterThanOrEqual(0);
					expect(box.x + box.width, `${tag} 不應超出右緣`).toBeLessThanOrEqual(viewport.width);
				}
			}
		}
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

	test("開啟影片顯示比分後預覽出現置中的比分條", async ({ page }) => {
		const consoleIssues = trackConsoleIssues(page);
		await page.setViewportSize({ width: 1280, height: 720 });
		await page.goto("/scoreboard");
		await openRecording(page);

		const video = recordingRegion(page).locator("video");
		await enableOverlay(page);
		await expect
			.poll(() => video.evaluate((element) => (element as HTMLVideoElement).videoWidth))
			.toBeGreaterThan(0);
		await expectBarVisible(video);

		await overlaySwitch(page).click();
		await expect(overlaySwitch(page)).toHaveAttribute("aria-checked", "false");
		await expectBarAbsent(video);

		expect(
			consoleIssues,
			`不應有 console error/warning：\n${consoleIssues.join("\n")}`,
		).toEqual([]);
	});

	test("開啟影片顯示比分錄影後下載的影片含比分條且字幕照常產生", async ({ page }) => {
		const consoleIssues = trackConsoleIssues(page);
		await removeWebShare(page);
		await page.setViewportSize({ width: 1280, height: 720 });
		await page.goto("/scoreboard");
		await openRecording(page);

		const region = recordingRegion(page);
		await enableOverlay(page);
		// 預覽已有比分條才開始錄影，確保合成器已送出第一格
		await expectBarVisible(region.locator("video"));

		await region.getByRole("button", { name: zhTW.recording.panel.start }).click();
		const timerPrefix = zhTW.recording.panel.timer.split("{elapsed}")[0];
		await expect(region.getByText(new RegExp(`${timerPrefix}00:0[1-9]`))).toBeVisible();

		await page.getByRole("button", { name: /^我方贏這一球/ }).click();
		await expect(page.getByLabel(/我方目前 1 分/)).toBeVisible();
		await region.getByRole("button", { name: zhTW.recording.panel.stop }).click();

		const [videoDownload] = await Promise.all([
			page.waitForEvent("download"),
			region.getByRole("button", { name: zhTW.recording.result.saveVideo }).click(),
		]);
		const [srtDownload] = await Promise.all([
			page.waitForEvent("download"),
			region.getByRole("button", { name: zhTW.recording.result.downloadSrt }).click(),
		]);

		expect((await stat(await videoDownload.path())).size).toBeGreaterThan(0);
		const probe = await loadDownloadedVideo(page, videoDownload);
		await expectBarVisible(probe);

		const videoName = videoDownload.suggestedFilename();
		const srtName = srtDownload.suggestedFilename();
		expect(videoName.replace(/\.(mp4|webm)$/, "")).toBe(srtName.replace(/\.srt$/, ""));
		const { text: srt } = await readDownload(srtDownload);
		const captionAfterWin = zhTW.recording.caption.score
			.replace("{us}", "1")
			.replace("{them}", "0");
		expect(srt).toContain(captionAfterWin);

		expect(
			consoleIssues,
			`不應有 console error/warning：\n${consoleIssues.join("\n")}`,
		).toEqual([]);
	});

	test("影片顯示比分的選擇在重新整理後沿用", async ({ page }) => {
		const consoleIssues = trackConsoleIssues(page);
		await page.goto("/scoreboard");
		await openRecording(page);
		await enableOverlay(page);

		await page.reload();
		await openRecording(page);
		await expect(overlaySwitch(page)).toHaveAttribute("aria-checked", "true");

		expect(
			consoleIssues,
			`不應有 console error/warning：\n${consoleIssues.join("\n")}`,
		).toEqual([]);
	});

	test("窄螢幕開啟錄影後比分開關與畫質同列且不遮住贏球鈕", async ({ page }) => {
		// 不關閉「建議橫向」提示列：關掉會使贏球鈕上移而相交，不是使用者實際會遇到的狀況。
		// 測試環境的螢幕常亮申請會失敗並多一行提示，屬正常。
		const consoleIssues = trackConsoleIssues(page);
		const scenarios = [
			{ width: 360, height: 660, quality: "720p" },
			{ width: 360, height: 740, quality: "1080p" },
		];
		for (const scenario of scenarios) {
			const tag = `${scenario.width}x${scenario.height} ${scenario.quality}`;
			await page.evaluate(() => window.localStorage.clear());
			await page.setViewportSize({ width: scenario.width, height: scenario.height });
			await page.goto("/scoreboard");
			// 畫質偏好在開啟懸浮框時讀取，所以寫入後重新載入再開啟
			await page.evaluate(
				([key, quality]) => window.localStorage.setItem(key, quality),
				[QUALITY_KEY, scenario.quality],
			);
			await page.goto("/scoreboard");
			await page.getByRole("button", { name: zhTW.scoreboard.focus.enter }).click();
			await expect(page.getByRole("button", { name: zhTW.scoreboard.focus.exit })).toBeVisible();
			await openRecording(page);

			await expectSwitchOnQualityRow(page, tag);

			const regionBox = await recordingRegion(page).boundingBox();
			expect(regionBox, `${tag} 懸浮框應可見`).not.toBeNull();
			if (regionBox) {
				expect(regionBox.x, tag).toBeGreaterThanOrEqual(0);
				expect(regionBox.y, tag).toBeGreaterThanOrEqual(0);
				expect(regionBox.x + regionBox.width, tag).toBeLessThanOrEqual(scenario.width);
				expect(regionBox.y + regionBox.height, tag).toBeLessThanOrEqual(scenario.height);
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
			}

			// 專注模式會附帶全螢幕，不退出就無法在下一輪調整視窗大小
			await page.getByRole("button", { name: zhTW.scoreboard.focus.exit }).click();
			await expect(page.getByRole("button", { name: zhTW.scoreboard.focus.enter })).toBeVisible();
		}

		expect(
			consoleIssues,
			`不應有 console error/warning：\n${consoleIssues.join("\n")}`,
		).toEqual([]);
	});
});
