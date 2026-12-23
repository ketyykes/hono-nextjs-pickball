import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import { HISTORY_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import zh from "@/messages/zh-TW.json";
import { isBrowserNoise } from "../helpers/browser-noise";

// 今日戰報圖片：字型載入、畫布繪製與 PNG 編碼（lib/matchmaker/recap-canvas.ts）只能在真實瀏覽器驗收，
// 統計與版面規則由單元測試守住。文案取自翻譯檔，等待一律以可見性或事件為準。

const history = zh.matchmakerHistory;
const recapText = history.recap;

/** 四個項目都有結果時的圖片尺寸，見 recap-scene.test.ts */
const IMAGE_WIDTH = 1080;
const FULL_IMAGE_HEIGHT = 1520;
/** recap-scene.ts 的底色 #0f172a */
const BACKGROUND_RGB = [15, 23, 42];
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** 五場範例：第一隊、第二隊、比分 */
const FIVE_MATCHES = [
	{ teamA: ["a", "b"], teamB: ["c", "d"], score: [11, 9] },
	{ teamA: ["a", "b"], teamB: ["c", "d"], score: [11, 4] },
	{ teamA: ["a", "c"], teamB: ["b", "d"], score: [11, 7] },
	{ teamA: ["a", "b"], teamB: ["c", "e"], score: [13, 11] },
	{ teamA: ["a", "d"], teamB: ["b", "c"], score: [6, 11] },
] as const;

// 歷史頁預設顯示「今日」，playedAt 因此取測試當下；各場只差 1 毫秒，避免剛過午夜時落到昨天
function buildEntries() {
	const now = Date.now();
	const toTeam = (ids: readonly string[]) => ({
		rating: 5,
		players: ids.map((id) => ({ id, name: `球友${id.toUpperCase()}`, ratingBefore: 5, ratingAfter: 5 })),
	});
	return FIVE_MATCHES.map(({ teamA, teamB, score: [scoreA, scoreB] }, index) => ({
		matchId: `e2e-recap-${index + 1}`,
		courtNumber: 1,
		playedAt: new Date(now + index).toISOString(),
		format: "doubles",
		doublesComposition: "general",
		teamA: toTeam(teamA),
		teamB: toTeam(teamB),
		scoreA,
		scoreB,
		winner: scoreA > scoreB ? "teamA" : "teamB",
	}));
}

async function seedHistory(page: Page): Promise<void> {
	await page.addInitScript(
		({ key, value }) => {
			window.localStorage.setItem(key, value);
		},
		{ key: HISTORY_STORAGE_KEY, value: JSON.stringify({ version: 1, entries: buildEntries() }) },
	);
}

function trackConsoleIssues(page: Page): string[] {
	const issues: string[] = [];
	page.on("console", (message) => {
		if (isBrowserNoise(message.text())) return;
		if (message.type() === "error" || message.type() === "warning") {
			issues.push(`[console.${message.type()}] ${message.text()}`);
		}
	});
	page.on("pageerror", (error) => {
		issues.push(`[pageerror] ${error.message}`);
	});
	return issues;
}

function triggerOf(page: Page): Locator {
	return page.getByRole("main").getByRole("button", { name: recapText.trigger, exact: true });
}

function readStorage(page: Page): Promise<Record<string, string>> {
	return page.evaluate(() => ({ ...window.localStorage }));
}

/** 等預覽圖解碼完成並回傳它的網址 */
async function waitForPreview(dialog: Locator): Promise<string> {
	const preview = dialog.getByRole("img");
	await expect(preview).toBeVisible();
	await expect.poll(() => preview.evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBe(IMAGE_WIDTH);
	return preview.evaluate((image) => (image as HTMLImageElement).src);
}

test("今日戰報可預覽、隱藏姓名並下載 PNG，過程不寫入也不送出資料", async ({ page }) => {
	const issues = trackConsoleIssues(page);
	await seedHistory(page);
	// 各瀏覽器對分享檔案的支援不同，一律停用，固定走下載
	await page.addInitScript(() => {
		for (const name of ["canShare", "share"]) {
			Object.defineProperty(navigator, name, { configurable: true, value: undefined });
		}
	});

	await page.goto("/matchmaker/history");
	await expect(triggerOf(page)).toBeVisible();
	const storageBefore = await readStorage(page);
	const requests: { method: string; path: string }[] = [];
	page.on("request", (request) => {
		requests.push({ method: request.method(), path: new URL(request.url()).pathname });
	});

	await triggerOf(page).click();
	const dialog = page.getByRole("dialog", { name: recapText.title });
	await expect(dialog.getByText(recapText.namesNotice, { exact: true })).toBeVisible();
	const namedSrc = await waitForPreview(dialog);

	await dialog.getByRole("checkbox", { name: recapText.hideNames }).check();
	// 提示文字與收起舊圖在同一次更新，看到新提示後出現的預覽圖就是新圖
	await expect(dialog.getByText(recapText.hiddenNotice, { exact: true })).toBeVisible();
	expect(await waitForPreview(dialog)).not.toBe(namedSrc);

	const saveButton = dialog.getByRole("button", { name: recapText.save, exact: true });
	const [download] = await Promise.all([page.waitForEvent("download"), saveButton.click()]);

	expect(download.suggestedFilename()).toMatch(/^pickleball-recap-\d{8}\.png$/);
	const bytes = await readFile(await download.path());
	expect([...bytes.subarray(0, PNG_SIGNATURE.length)]).toEqual(PNG_SIGNATURE);
	// IHDR 固定是第一個區塊，寬高為第 16～23 位元組（big-endian）
	expect({ width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }).toEqual({
		width: IMAGE_WIDTH,
		height: FULL_IMAGE_HEIGHT,
	});
	const cornerRgb = await page.evaluate(async (base64) => {
		const data = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
		const bitmap = await createImageBitmap(new Blob([data], { type: "image/png" }));
		const canvas = document.createElement("canvas");
		canvas.width = 1;
		canvas.height = 1;
		const context = canvas.getContext("2d");
		if (context === null) throw new Error("需要 2D context 才能取樣");
		context.drawImage(bitmap, 0, 0);
		return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
	}, bytes.toString("base64"));
	expect(cornerRgb).toEqual(BACKGROUND_RGB);

	expect(await readStorage(page)).toEqual(storageBefore);
	// /__nextjs 開頭的是 dev server 自己的請求
	const appRequests = requests.filter(({ path }) => !path.startsWith("/__nextjs"));
	expect(appRequests.filter(({ method, path }) => method !== "GET" || path.includes("/api/matchmaker/"))).toEqual([]);
	expect(issues).toEqual([]);
});

test("支援分享檔案時把戰報圖片交給系統分享", async ({ page }) => {
	const issues = trackConsoleIssues(page);
	await seedHistory(page);
	await page.addInitScript(() => {
		const shared: { name: string; type: string; size: number }[] = [];
		(window as unknown as { __sharedFiles: typeof shared }).__sharedFiles = shared;
		Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });
		Object.defineProperty(navigator, "share", {
			configurable: true,
			value: async (data: { files: File[] }) => {
				const [file] = data.files;
				shared.push({ name: file.name, type: file.type, size: file.size });
			},
		});
	});
	const downloads: string[] = [];
	page.on("download", (download) => {
		downloads.push(download.suggestedFilename());
	});

	await page.goto("/matchmaker/history");
	await triggerOf(page).click();
	const dialog = page.getByRole("dialog", { name: recapText.title });
	await waitForPreview(dialog);
	const saveButton = dialog.getByRole("button", { name: recapText.save, exact: true });
	await saveButton.click();
	// 分享結束後按鈕才恢復可用，此時若有退回下載也已經觸發
	await expect(saveButton).toBeEnabled();

	const shared = await page.evaluate(
		() => (window as unknown as { __sharedFiles: { name: string; type: string; size: number }[] }).__sharedFiles,
	);
	expect(shared).toHaveLength(1);
	expect(shared[0].name).toMatch(/^pickleball-recap-\d{8}\.png$/);
	expect(shared[0].type).toBe("image/png");
	expect(shared[0].size).toBeGreaterThan(0);
	expect(downloads).toEqual([]);
	expect(issues).toEqual([]);
});
