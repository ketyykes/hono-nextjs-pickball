import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import { HISTORY_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { isBrowserNoise } from "../helpers/browser-noise";

// 英文戰報圖片：以真實字型量測，確認英文較長時每段文字仍在畫布內。
// 記錄 fillText 的做法同 matchmaker-data.spec.ts；戰報的畫布沒有縮放，座標即圖片像素。

const recapText = en.matchmakerHistory.recap;

/** a、b 為長姓名，圖上應被截斷 */
const PLAYER_NAMES: Readonly<Record<string, string>> = {
	a: "Alexandria Montgomery-Fitzgerald",
	b: "Bartholomew Featherstonehaugh",
	c: "Cara",
	d: "Dan",
	e: "Eve",
};

/** 五場範例：第一隊、第二隊、比分 */
const FIVE_MATCHES = [
	{ teamA: ["a", "b"], teamB: ["c", "d"], score: [11, 9] },
	{ teamA: ["a", "b"], teamB: ["c", "d"], score: [11, 4] },
	{ teamA: ["a", "c"], teamB: ["b", "d"], score: [11, 7] },
	{ teamA: ["a", "b"], teamB: ["c", "e"], score: [13, 11] },
	{ teamA: ["a", "d"], teamB: ["b", "c"], score: [6, 11] },
] as const;

interface FillTextLogEntry {
	text: string;
	x: number;
	align: CanvasTextAlign;
	width: number;
	canvasWidth: number;
}

// 歷史頁預設顯示「今日」，playedAt 因此取測試當下；各場只差 1 毫秒，避免剛過午夜時落到昨天
function buildEntries() {
	const now = Date.now();
	const toTeam = (ids: readonly string[]) => ({
		rating: 5,
		players: ids.map((id) => ({ id, name: PLAYER_NAMES[id], ratingBefore: 5, ratingAfter: 5 })),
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

async function recordFillText(page: Page): Promise<void> {
	await page.addInitScript(() => {
		const log: { text: string; x: number; align: CanvasTextAlign; width: number; canvasWidth: number }[] = [];
		(window as unknown as { __fillTextLog: typeof log }).__fillTextLog = log;
		const original = CanvasRenderingContext2D.prototype.fillText;
		CanvasRenderingContext2D.prototype.fillText = function (
			this: CanvasRenderingContext2D,
			...args: Parameters<typeof original>
		) {
			const [text, x] = args;
			log.push({
				text,
				x,
				align: this.textAlign,
				width: this.measureText(text).width,
				canvasWidth: this.canvas.width,
			});
			original.apply(this, args);
		};
	});
}

function horizontalEdges({ x, width, align }: FillTextLogEntry): { left: number; right: number } {
	if (align === "left") return { left: x, right: x + width };
	if (align === "right") return { left: x - width, right: x };
	return { left: x - width / 2, right: x + width / 2 };
}

/** 版面高度；不受視窗開啟動畫的縮放影響 */
function layoutHeight(target: Locator): Promise<number> {
	return target.evaluate((element) => (element as HTMLElement).offsetHeight);
}

test("英文戰報圖片文字為英文且不超出畫布，手機寬度不溢出", async ({ page }, testInfo) => {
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
	await page.addInitScript(
		({ key, value }) => {
			window.localStorage.setItem(key, value);
		},
		{ key: HISTORY_STORAGE_KEY, value: JSON.stringify({ version: 1, entries: buildEntries() }) },
	);
	await recordFillText(page);

	await page.goto("/en/matchmaker/history");
	const trigger = page.getByRole("main").getByRole("button", { name: recapText.trigger, exact: true });
	// 視窗開啟後背景對輔助技術隱藏，以角色查不到這顆按鈕，所以先量
	expect(await layoutHeight(trigger), "入口按鈕高度").toBeGreaterThanOrEqual(44);
	await trigger.click();
	const dialog = page.getByRole("dialog", { name: recapText.title });
	const preview = dialog.getByRole("img");
	await expect(preview).toBeVisible();

	const log = await page.evaluate(
		() => (window as unknown as { __fillTextLog: FillTextLogEntry[] }).__fillTextLog,
	);
	expect(log.length, "畫布應有繪製文字").toBeGreaterThan(0);
	for (const entry of log) {
		expect(entry.canvasWidth).toBe(1080);
		expect(entry.text, `畫布文字「${entry.text}」不應含中日韓字元`).not.toMatch(CJK_PATTERN);
		const { left, right } = horizontalEdges(entry);
		expect(left, `畫布文字「${entry.text}」左緣`).toBeGreaterThanOrEqual(0);
		expect(right, `畫布文字「${entry.text}」右緣`).toBeLessThanOrEqual(entry.canvasWidth);
	}
	const words = log.map((entry) => entry.text);
	expect(words).toContain(recapText.title);
	expect(words.some((word) => word.startsWith("Alex") && word.endsWith("…")), "長姓名應截斷").toBe(true);

	const pageWidths = await page.evaluate(() => ({
		scrollWidth: document.documentElement.scrollWidth,
		clientWidth: document.documentElement.clientWidth,
	}));
	expect(pageWidths.scrollWidth, "頁面不應水平捲動").toBeLessThanOrEqual(pageWidths.clientWidth);
	const dialogWidths = await dialog.evaluate((element) => ({
		scrollWidth: element.scrollWidth,
		clientWidth: element.clientWidth,
	}));
	expect(dialogWidths.scrollWidth, "視窗不應水平捲動").toBeLessThanOrEqual(dialogWidths.clientWidth);
	expect(
		await layoutHeight(dialog.getByText(recapText.hideNames, { exact: true })),
		"隱藏姓名文字的觸控高度",
	).toBeGreaterThanOrEqual(44);
	const saveButton = dialog.getByRole("button", { name: recapText.save, exact: true });
	expect(await layoutHeight(saveButton), "分享按鈕高度").toBeGreaterThanOrEqual(44);

	await testInfo.attach("session-recap-en", { body: await preview.screenshot(), contentType: "image/png" });
	expect(issues).toEqual([]);
});
