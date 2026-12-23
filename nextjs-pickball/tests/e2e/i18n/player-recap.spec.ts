import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { createTranslator } from "next-intl";

import { HISTORY_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { isBrowserNoise } from "../helpers/browser-noise";

// 個人戰績圖：繪製、下載與手機版面只能在真實瀏覽器驗收，統計與版面規則由單元測試守住。

/** a 為長姓名，圖上的標題應被截斷 */
const PLAYER_NAMES: Readonly<Record<string, string>> = {
	a: "Alexandria Montgomery-Fitzgerald of Westchester",
	b: "Bartholomew Featherstonehaugh",
	c: "Cara",
	d: "Dan",
	e: "Eve",
};

const FIVE_MATCHES = [
	{ teamA: ["a", "b"], teamB: ["c", "d"], score: [11, 9] },
	{ teamA: ["a", "b"], teamB: ["c", "d"], score: [11, 4] },
	{ teamA: ["a", "c"], teamB: ["b", "d"], score: [11, 7] },
	{ teamA: ["a", "b"], teamB: ["c", "e"], score: [13, 11] },
	{ teamA: ["a", "d"], teamB: ["b", "c"], score: [6, 11] },
] as const;

interface FillTextLogEntry {
	text: string;
	left: number;
	right: number;
	canvasWidth: number;
}

// 統計頁預設顯示「今日」，playedAt 因此取測試當下；各場只差 1 毫秒，避免剛過午夜時落到昨天
function buildEntries() {
	const now = Date.now();
	const toTeam = (ids: readonly string[]) => ({
		rating: 5,
		players: ids.map((id) => ({ id, name: PLAYER_NAMES[id], ratingBefore: 5, ratingAfter: 5 })),
	});
	return FIVE_MATCHES.map(({ teamA, teamB, score: [scoreA, scoreB] }, index) => ({
		matchId: `e2e-player-recap-${index + 1}`,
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

/** 種入紀錄、停用系統分享（固定走下載），並記下畫布上每段文字的左右緣 */
async function preparePage(page: Page): Promise<void> {
	await page.addInitScript(
		({ key, value }) => {
			window.localStorage.setItem(key, value);
			for (const name of ["canShare", "share"]) {
				Object.defineProperty(navigator, name, { configurable: true, value: undefined });
			}
			const log: { text: string; left: number; right: number; canvasWidth: number }[] = [];
			(window as unknown as { __fillTextLog: typeof log }).__fillTextLog = log;
			const original = CanvasRenderingContext2D.prototype.fillText;
			CanvasRenderingContext2D.prototype.fillText = function (
				this: CanvasRenderingContext2D,
				...args: Parameters<typeof original>
			) {
				const [text, x] = args;
				const { width } = this.measureText(text);
				let left = x - width / 2;
				if (this.textAlign === "left") left = x;
				if (this.textAlign === "right") left = x - width;
				log.push({ text, left, right: left + width, canvasWidth: this.canvas.width });
				original.apply(this, args);
			};
		},
		{ key: HISTORY_STORAGE_KEY, value: JSON.stringify({ version: 1, entries: buildEntries() }) },
	);
}

/** 版面高度；不受視窗開啟動畫的縮放影響 */
function layoutHeight(target: Locator): Promise<number> {
	return target.evaluate((element) => (element as HTMLElement).offsetHeight);
}

function readStorage(page: Page): Promise<Record<string, string>> {
	return page.evaluate(() => ({ ...window.localStorage }));
}

test("個人戰績圖可選擇球員並下載", async ({ page }) => {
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
	await page.setViewportSize({ width: 375, height: 667 });
	await preparePage(page);

	for (const { path, locale, messages } of [
		{ path: "/matchmaker/stats", locale: "zh-TW", messages: zh },
		{ path: "/en/matchmaker/stats", locale: "en", messages: en },
	] as const) {
		const text = messages.matchmakerStats.playerRecap;
		const shared = messages.matchmakerHistory.recap;
		const closestWin = createTranslator({ locale, messages, namespace: "matchmakerStats.playerRecap" })("closestWin", {
			count: 4,
		});
		await page.goto(path);
		const trigger = page.getByRole("main").getByRole("button", { name: text.trigger, exact: true });
		// 視窗開啟後背景對輔助技術隱藏，以角色查不到這顆按鈕，所以先量
		expect(await layoutHeight(trigger), "入口按鈕高度").toBeGreaterThanOrEqual(44);
		const storageBefore = await readStorage(page);
		const writes: string[] = [];
		const recordWrite = (request: { method(): string; url(): string }) => {
			// /__nextjs 開頭的是 dev server 自己的請求
			if (request.method() !== "GET" && !new URL(request.url()).pathname.startsWith("/__nextjs")) {
				writes.push(`${request.method()} ${request.url()}`);
			}
		};
		page.on("request", recordWrite);

		await trigger.click();
		const dialog = page.getByRole("dialog", { name: text.title });
		const select = dialog.getByRole("combobox", { name: text.playerLabel, exact: true });
		expect(await layoutHeight(select), "選單高度").toBeGreaterThanOrEqual(44);
		await expect(dialog.getByRole("img")).toHaveCount(0);
		await select.selectOption("a");
		await expect(dialog.getByRole("img")).toBeVisible();

		const log = await page.evaluate(
			() => (window as unknown as { __fillTextLog: FillTextLogEntry[] }).__fillTextLog,
		);
		expect(log.map((entry) => entry.text)).toEqual(
			expect.arrayContaining([closestWin, shared.longestWinStreak, text.topPartner]),
		);
		expect(log[1].text, "標題為截斷後的姓名").toMatch(/^Alexandria.*…$/);
		for (const entry of log) {
			expect(entry.canvasWidth).toBe(1080);
			expect(entry.left, `畫布文字「${entry.text}」左緣`).toBeGreaterThanOrEqual(0);
			expect(entry.right, `畫布文字「${entry.text}」右緣`).toBeLessThanOrEqual(entry.canvasWidth);
			if (messages === en) expect(entry.text).not.toMatch(CJK_PATTERN);
		}

		const saveButton = dialog.getByRole("button", { name: shared.save, exact: true });
		const [download] = await Promise.all([page.waitForEvent("download"), saveButton.click()]);
		expect(download.suggestedFilename()).toMatch(/^pickleball-recap-\d{8}\.png$/);
		const bytes = await readFile(await download.path());
		// IHDR 固定是第一個區塊，寬為第 16～19 位元組（big-endian）
		expect(bytes.readUInt32BE(16)).toBe(1080);

		// 重新產圖時清空記錄，之後記到的都是隱藏姓名的圖
		await page.evaluate(() => {
			(window as unknown as { __fillTextLog: FillTextLogEntry[] }).__fillTextLog.length = 0;
		});
		await dialog.getByRole("checkbox", { name: shared.hideNames }).check();
		await expect(dialog.getByText(text.hiddenNotice, { exact: true })).toBeVisible();
		await expect(dialog.getByRole("img")).toBeVisible();
		const hiddenWords = await page.evaluate(() =>
			(window as unknown as { __fillTextLog: FillTextLogEntry[] }).__fillTextLog.map((entry) => entry.text),
		);
		expect(hiddenWords).toContain(text.title);
		// 截斷後的姓名也不得出現，只比對前 4 個字
		for (const name of Object.values(PLAYER_NAMES)) {
			expect(hiddenWords.filter((word) => word.startsWith(name.slice(0, 4)))).toEqual([]);
		}

		const widths = await page.evaluate(() => ({
			scroll: document.documentElement.scrollWidth,
			client: document.documentElement.clientWidth,
		}));
		expect(widths.scroll, "頁面沒有水平捲動").toBeLessThanOrEqual(widths.client);
		expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth), "視窗沒有水平捲動").toBe(true);
		expect(await readStorage(page)).toEqual(storageBefore);
		expect(writes).toEqual([]);
		page.off("request", recordWrite);
	}
	expect(issues).toEqual([]);
});
