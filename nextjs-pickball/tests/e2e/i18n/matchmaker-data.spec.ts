import { Buffer } from "node:buffer";
import { test, expect } from "@playwright/test";
import type { Download, Locator, Page } from "@playwright/test";
import { createTranslator } from "next-intl";

import { HISTORY_STORAGE_KEY, ROSTER_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import { SITE_ORIGIN } from "@/lib/site-origin";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { ROSTER_CSV_HEADERS } from "@/tests/zh-text/csv-vocabulary";

// 英文語系的歷史、統計、資料頁與對戰頁的匯出入口（匯出圖、列印版）。
// 本機資料以 addInitScript 在頁面 script 執行前寫入 localStorage（key 取自 lib/matchmaker/storage-keys.ts），
// 球員姓名一律用英文，讓「main 不含中日韓字元」可以整段斷言。
// 期望文字取自 en.json 或 delta 的字面量；不使用 waitForTimeout，一律等待可見性或事件。

const CREATED_AT = "2026-01-01T00:00:00.000Z";
const PENDING_ELEMENT = '[data-sync-status="pending"]';
const MOBILE_VIEWPORT = { width: 375, height: 800 } as const;
const NARROW_WIDTHS = [320, 375] as const;

// 英文歷史 CSV 的標題列，逐字取自 delta spec；刻意不從詞彙模組推導，詞彙被改壞時才抓得到
const EN_HISTORY_CSV_HEADER =
	"Date,Time,Format,Doubles type,Court,Team 1 players,Team 2 players,Score,Winner,Rating before,Rating after";

const ENGLISH_NAMES = ["Amy", "Ben", "Cara", "Dan"] as const;

// ICU 壞掉或缺 key 時 createTranslator 預設回傳 key 路徑，頁面也會顯示同一個 key 路徑，斷言會空洞通過；
// 所以遇錯一律拋出
function translatorFor(namespace: string) {
	return createTranslator({
		locale: "en",
		messages: en,
		namespace: namespace as never,
		onError: (error) => {
			throw error;
		},
	});
}

const tLabels = translatorFor("matchmakerLabels") as (key: string, values?: Record<string, unknown>) => string;
const tScene = translatorFor("matchmakerExport.scene") as (key: string, values?: Record<string, unknown>) => string;
const tPlayers = translatorFor("players.page") as (key: string, values?: Record<string, unknown>) => string;
const tRosterCsv = translatorFor("matchmakerData.rosterCsv") as (
	key: string,
	values?: Record<string, unknown>,
) => string;

function buildTestPlayer(index: number) {
	return {
		id: `e2e-data-player-${index}`,
		name: ENGLISH_NAMES[index - 1],
		gender: "other" as const,
		colorFrom: "#4f46e5",
		colorTo: "#818cf8",
		rating: 5,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: CREATED_AT,
	};
}

function buildHistoryEntries(playedAt: string) {
	const [amy, ben, cara, dan] = [1, 2, 3, 4].map(buildTestPlayer);
	return [
		{
			matchId: "e2e-data-match-1",
			courtNumber: 1,
			playedAt,
			format: "singles" as const,
			teamA: { players: [{ id: amy.id, name: amy.name, ratingBefore: 5, ratingAfter: 5.1 }], rating: 5 },
			teamB: { players: [{ id: ben.id, name: ben.name, ratingBefore: 5, ratingAfter: 4.9 }], rating: 5 },
			scoreA: 11,
			scoreB: 7,
			winner: "teamA" as const,
		},
		{
			matchId: "e2e-data-match-2",
			courtNumber: 2,
			playedAt,
			format: "doubles" as const,
			doublesComposition: "general" as const,
			teamA: {
				players: [
					{ id: amy.id, name: amy.name, ratingBefore: 5.1, ratingAfter: 5.2 },
					{ id: cara.id, name: cara.name, ratingBefore: 5, ratingAfter: 5.1 },
				],
				rating: 5.05,
			},
			teamB: {
				players: [
					{ id: ben.id, name: ben.name, ratingBefore: 4.9, ratingAfter: 4.8 },
					{ id: dan.id, name: dan.name, ratingBefore: 5, ratingAfter: 4.9 },
				],
				rating: 4.95,
			},
			scoreA: 11,
			scoreB: 9,
			winner: "teamA" as const,
		},
	];
}

async function seedRoster(page: Page): Promise<void> {
	const players = [1, 2, 3, 4].map(buildTestPlayer);
	await page.addInitScript(
		({ key, value }) => {
			window.localStorage.setItem(key, value);
		},
		{ key: ROSTER_STORAGE_KEY, value: JSON.stringify({ version: 1, players }) },
	);
}

// 歷史頁與統計頁預設顯示「今日」，playedAt 因此取測試當下的時間
async function seedHistory(page: Page): Promise<void> {
	const entries = buildHistoryEntries(new Date().toISOString());
	await page.addInitScript(
		({ key, value }) => {
			window.localStorage.setItem(key, value);
		},
		{ key: HISTORY_STORAGE_KEY, value: JSON.stringify({ version: 1, entries }) },
	);
}

async function expectNoCjk(locator: Locator, label: string): Promise<void> {
	await expect(locator, `${label} 可見`).toBeVisible();
	const text = await locator.innerText();
	expect(text, `${label} 不應含中日韓字元`).not.toMatch(CJK_PATTERN);
}

// 畫布 fillText 的一筆紀錄；座標、寬度皆為 ctx.scale 還原後的邏輯單位
interface FillTextLogEntry {
	text: string;
	x: number;
	align: CanvasTextAlign;
	width: number;
	maxWidth: number | null;
	canvasWidth: number;
}

// 依 textAlign 由錨點 x 推算實際繪製的左右緣；有 maxWidth 時瀏覽器會把字壓到不超過它
function horizontalEdges(entry: FillTextLogEntry): { left: number; right: number } {
	let drawnWidth = entry.width;
	if (entry.maxWidth !== null) {
		drawnWidth = Math.min(entry.width, entry.maxWidth);
	}
	if (entry.align === "left" || entry.align === "start") {
		return { left: entry.x, right: entry.x + drawnWidth };
	}
	if (entry.align === "right" || entry.align === "end") {
		return { left: entry.x - drawnWidth, right: entry.x };
	}
	return { left: entry.x - drawnWidth / 2, right: entry.x + drawnWidth / 2 };
}

async function readDownloadText(download: Download): Promise<string> {
	const stream = await download.createReadStream();
	expect(stream, "下載應有內容串流").not.toBeNull();
	const chunks: Buffer[] = [];
	if (stream !== null) {
		for await (const chunk of stream) {
			chunks.push(chunk as Buffer);
		}
	}
	return Buffer.concat(chunks).toString("utf-8");
}

// 列出溢出的互動元素，同時檢查兩種溢出：右緣超出可視寬度（document.documentElement.clientWidth，
// 不含捲軸），以及文字撐出元素框外（scrollWidth > clientWidth）。失敗時能直接看出是哪顆按鈕。
// 寬度為 0 的元素（隱藏）不算；導覽列標誌以偽元素擴大點擊範圍（SiteNavbar.tsx），會算進 scrollWidth
// 但不是內容溢出，量測時先移除；表格本來就設計成在容器內水平捲動，不在掃描對象內
async function findOverflowingControls(scope: Page | Locator): Promise<string[]> {
	return scope.locator("button, a, [role=combobox]").evaluateAll((elements) => {
		const style = document.createElement("style");
		style.textContent = "header a::before { content: none !important; }";
		document.head.append(style);
		const viewportWidth = document.documentElement.clientWidth;
		const problems: string[] = [];
		for (const element of elements) {
			const rect = element.getBoundingClientRect();
			if (rect.width === 0) {
				continue;
			}
			const label = (element.textContent ?? "").trim();
			if (rect.right > viewportWidth + 0.5) {
				problems.push(`${label} (right ${rect.right} > ${viewportWidth})`);
			}
			if (element.scrollWidth > element.clientWidth) {
				problems.push(`${label} (scrollWidth ${element.scrollWidth} > clientWidth ${element.clientWidth})`);
			}
		}
		style.remove();
		return problems;
	});
}

// 以 document.documentElement.clientWidth（不含捲軸）比較：window.innerWidth 含垂直捲軸，
// 捲軸佔位時會放過恰好被捲軸蓋住的溢出
async function expectNoHorizontalScroll(page: Page, label: string): Promise<void> {
	const metrics = await page.evaluate(() => ({
		scrollWidth: document.documentElement.scrollWidth,
		clientWidth: document.documentElement.clientWidth,
	}));
	expect(metrics.scrollWidth, `${label} 不應水平捲動`).toBeLessThanOrEqual(metrics.clientWidth);
}

// 停用 JavaScript 只看伺服器輸出；test.use 會套用到所在 describe 的全部 test，所以獨立成一組
test.describe("英文語系的資料工具頁（只看伺服器輸出）", () => {
	test.use({ javaScriptEnabled: false });

	test("英文語系的歷史頁、統計頁與資料頁在 JavaScript 載入前即為英文且不含對戰時間", async ({ page }) => {
		await page.goto("/en/matchmaker/data");
		const dataMain = page.getByRole("main");
		await expect(dataMain.getByRole("heading", { level: 1, name: en.matchmakerData.page.title })).toBeVisible();
		await expect(dataMain.getByRole("heading", { name: en.matchmakerData.json.title })).toBeVisible();
		await expectNoCjk(dataMain, "資料頁 main");

		await page.goto("/en/matchmaker/history");
		const historyMain = page.getByRole("main");
		await expect(historyMain.getByRole("heading", { level: 1, name: en.matchmakerHistory.page.title })).toBeVisible();
		await expect(historyMain.locator("time"), "歷史頁伺服器輸出不應含對戰時間").toHaveCount(0);
		await expect(historyMain.locator(PENDING_ELEMENT).first()).toBeVisible();
		await expectNoCjk(historyMain, "歷史頁 main");

		await page.goto("/en/matchmaker/stats");
		const statsMain = page.getByRole("main");
		// 統計頁的等待中屬性掛在 main 本身，locator.locator() 只搜子孫，所以要從 page 層選
		await expect(page.locator(`main${PENDING_ELEMENT}`)).toBeVisible();
		await expect(statsMain.locator("time"), "統計頁伺服器輸出不應含對戰時間").toHaveCount(0);
		await expectNoCjk(statsMain, "統計頁 main");
	});
});

test.describe("英文語系的資料工具頁", () => {
	test("英文語系匯出英文標題的歷史 CSV，且可匯入中文標題的名單 CSV", async ({ page }) => {
		// 只種歷史：確認匯入會 location.reload，addInitScript 每次載入都重跑，種名單會蓋掉剛匯入的結果
		await seedHistory(page);
		await page.goto("/en/matchmaker/data");

		const [download] = await Promise.all([
			page.waitForEvent("download"),
			page.getByRole("button", { name: en.matchmakerData.historyCsv.export, exact: true }).click(),
		]);
		const rawCsvText = await readDownloadText(download);
		expect(rawCsvText.charCodeAt(0), "匯出檔應以 UTF-8 BOM（U+FEFF）開頭").toBe(0xfeff);
		const csvText = rawCsvText.slice(1);
		const lines = csvText.split(/\r?\n/).filter((line) => line !== "");
		expect(lines[0], "第一列應為英文標題").toBe(EN_HISTORY_CSV_HEADER);
		expect(lines, "標題列加兩筆歷史").toHaveLength(3);
		// 比分欄依語系用 en dash（U+2013）：半形冒號會被試算表轉成時間。只看比分欄，時間欄本來就是 HH:mm:ss
		const scoreIndex = lines[0].split(",").indexOf("Score");
		const scores = lines.slice(1).map((line) => line.split(",")[scoreIndex]);
		expect(scores, "比分欄依 fixture 為 11–7、11–9（en dash）").toEqual(["11\u20137", "11\u20139"]);
		for (const score of scores) {
			expect(score, "英文比分不應以冒號分隔").not.toMatch(/\d+:\d+/);
		}
		expect(csvText, "整份檔案（球員為英文姓名）不應含中日韓字元").not.toMatch(CJK_PATTERN);

		// 中文標題的名單 CSV：英文介面也要辨識
		const rosterCsv = [
			[
				ROSTER_CSV_HEADERS.name,
				ROSTER_CSV_HEADERS.gender,
				ROSTER_CSV_HEADERS.rating,
				ROSTER_CSV_HEADERS.colorFrom,
				ROSTER_CSV_HEADERS.colorTo,
			].join(","),
			"Zoe,女,3.50,,",
			"Yan,男,4.20,,",
		].join("\n");
		await page.getByTestId("roster-csv-import-input").setInputFiles({
			name: "roster.csv",
			mimeType: "text/csv",
			buffer: Buffer.from(rosterCsv),
		});

		await expect(page.getByText(tRosterCsv("count", { count: 2 }), { exact: true })).toBeVisible();

		await Promise.all([
			page.waitForEvent("load"),
			page.getByRole("button", { name: en.matchmakerData.rosterCsv.confirm, exact: true }).click(),
		]);

		await page.goto("/en/matchmaker/players");
		const main = page.getByRole("main");
		await expect(main.getByText("Zoe", { exact: true })).toBeVisible();
		await expect(main.getByText("Yan", { exact: true })).toBeVisible();
		await expect(main.getByText(tPlayers("count", { count: 2 }), { exact: true })).toBeVisible();
	});

	test("英文語系的歷史頁與統計頁顯示英文且不溢出手機寬度", async ({ page }) => {
		await seedRoster(page);
		await seedHistory(page);
		await page.setViewportSize(MOBILE_VIEWPORT);

		await page.goto("/en/matchmaker/history");
		const historyMain = page.getByRole("main");
		await expect(historyMain.getByRole("heading", { level: 1, name: en.matchmakerHistory.page.title })).toBeVisible();
		await expect(historyMain.getByText(tLabels("court", { number: 1 }), { exact: true })).toBeVisible();
		const rangeGroup = historyMain.getByRole("radiogroup", { name: en.matchmakerHistory.range.groupLabel });
		for (const label of Object.values(en.matchmakerHistory.range).filter((value) => value !== en.matchmakerHistory.range.groupLabel)) {
			await expect(rangeGroup.getByRole("radio", { name: label, exact: true })).toBeVisible();
		}
		await expectNoCjk(historyMain, "歷史頁 main");
		await expectNoHorizontalScroll(page, "歷史頁");
		expect(await findOverflowingControls(page.locator("header, [data-section-nav], main")), "歷史頁溢出的控制項").toEqual([]);

		await page.goto("/en/matchmaker/stats");
		const statsMain = page.getByRole("main");
		await expect(statsMain.getByRole("heading", { level: 1, name: en.matchmakerStats.page.title })).toBeVisible();
		const columnKeys = [
			"rank",
			"player",
			"rating",
			"played",
			"record",
			"winRate",
			"ratingChange",
			"topPartner",
			"topOpponent",
		] as const;
		for (const key of columnKeys) {
			await expect(statsMain.getByRole("columnheader", { name: en.matchmakerStats.table[key], exact: true })).toBeVisible();
		}
		await expectNoCjk(statsMain, "統計頁 main");
		await expectNoHorizontalScroll(page, "統計頁");
		expect(await findOverflowingControls(page.locator("header, [data-section-nav], main")), "統計頁溢出的控制項").toEqual([]);
	});

	test("英文語系的資料頁與對戰頁匯出按鈕列在 320 與 375 寬度下不溢出", async ({ page }) => {
		await seedRoster(page);

		for (const width of NARROW_WIDTHS) {
			await page.setViewportSize({ width, height: 800 });
			await page.goto("/en/matchmaker/data");
			const dataMain = page.getByRole("main");
			await expect(dataMain.getByRole("heading", { level: 1, name: en.matchmakerData.page.title })).toBeVisible();
			// 清除區塊不看儲存模式、伺服器輸出就有；JSON 備份、歷史 CSV、名單 CSV 三個區塊在 hydration 前只顯示
			// 同步狀態提示，要等它們的按鈕都出現才代表該量的控制項都已渲染
			for (const name of [
				en.matchmakerData.json.export,
				en.matchmakerData.json.chooseFile,
				en.matchmakerData.historyCsv.export,
				en.matchmakerData.rosterCsv.chooseFile,
				en.matchmakerData.clear.trigger,
			]) {
				await expect(dataMain.getByRole("button", { name, exact: true })).toBeVisible();
			}
			await expectNoHorizontalScroll(page, `${width}px 資料頁`);
			expect(await findOverflowingControls(dataMain), `${width}px 資料頁溢出的控制項`).toEqual([]);
		}

		// 產生本輪只做一次：本輪存進 localStorage，重新載入後按鈕文字會變；改寬度只需重新排版
		await page.goto("/en/matchmaker");
		await page.getByRole("button", { name: en.matchStage.controls.generate, exact: true }).click();
		const exportJpgButton = page.getByRole("button", { name: en.matchmakerExport.exportJpg, exact: true });
		await expect(exportJpgButton).toBeEnabled();
		// ExportActions 的按鈕列是三顆按鈕的共同父層（flex flex-wrap）
		const exportRow = exportJpgButton.locator("..");
		await expect(exportRow.getByRole("button", { name: en.matchmakerExport.print, exact: true })).toBeVisible();
		await expect(exportRow.getByRole("button", { name: en.matchmakerExport.shareText, exact: true })).toBeVisible();

		for (const width of NARROW_WIDTHS) {
			await page.setViewportSize({ width, height: 800 });
			await expectNoHorizontalScroll(page, `${width}px 對戰頁`);
			expect(await findOverflowingControls(exportRow), `${width}px 匯出按鈕列溢出的控制項`).toEqual([]);
			for (const button of await exportRow.getByRole("button").all()) {
				const box = await button.boundingBox();
				expect(box?.height ?? 0, `${width}px「${await button.innerText()}」的觸控高度`).toBeGreaterThanOrEqual(44);
			}
		}
	});
});

test.describe("英文語系的匯出圖與列印版", () => {
	test("英文語系的匯出圖與列印版文字為英文且標題不超出畫布", async ({ page }) => {
		await seedRoster(page);
		// 包裝 fillText 記錄每次繪製的文字與以畫布字型量得的寬度。畫布位圖放大 2 倍並以 ctx.scale 還原，
		// measureText 回傳的是邏輯寬度，所以畫布寬也要除以目前的縮放才是同一個單位
		await page.addInitScript(() => {
			const log: {
				text: string;
				x: number;
				align: CanvasTextAlign;
				width: number;
				maxWidth: number | null;
				canvasWidth: number;
			}[] = [];
			(window as unknown as { __fillTextLog: typeof log }).__fillTextLog = log;
			const original = CanvasRenderingContext2D.prototype.fillText;
			CanvasRenderingContext2D.prototype.fillText = function (
				this: CanvasRenderingContext2D,
				text: string,
				x: number,
				y: number,
				maxWidth?: number,
			) {
				const scale = this.getTransform().a;
				log.push({
					text,
					x,
					align: this.textAlign,
					width: this.measureText(text).width,
					maxWidth: maxWidth ?? null,
					canvasWidth: this.canvas.width / scale,
				});
				if (maxWidth === undefined) {
					original.call(this, text, x, y);
				} else {
					original.call(this, text, x, y, maxWidth);
				}
			};
		});

		await page.goto("/en/matchmaker");
		await page.getByRole("button", { name: en.matchStage.controls.generate, exact: true }).click();

		const [download] = await Promise.all([
			page.waitForEvent("download"),
			page.getByRole("button", { name: en.matchmakerExport.exportJpg, exact: true }).click(),
		]);
		expect(download.suggestedFilename()).toMatch(/\.jpg$/);

		const log = await page.evaluate(
			() => (window as unknown as { __fillTextLog: FillTextLogEntry[] }).__fillTextLog,
		);
		expect(log.length, "畫布應有繪製文字").toBeGreaterThan(0);
		expect(
			log.some((entry) => entry.text.startsWith(en.matchmakerExport.scene.appName)),
			"應繪製以 App 名稱開頭的標題",
		).toBe(true);
		expect(
			log.some((entry) => entry.text === tScene("court", { number: 1 })),
			"應繪製英文場地標示",
		).toBe(true);
		for (const entry of log) {
			expect(entry.text, `畫布文字「${entry.text}」不應含中日韓字元`).not.toMatch(CJK_PATTERN);
			expect(entry.width, `畫布文字「${entry.text}」寬度不應超出畫布`).toBeLessThanOrEqual(entry.canvasWidth);
			// 依實際錨點與對齊方式推算的左右緣也要落在畫布內（置中標題、左對齊場地標示、右對齊比分狀態）
			const edges = horizontalEdges(entry);
			expect(edges.left, `畫布文字「${entry.text}」左緣不應超出畫布`).toBeGreaterThanOrEqual(0);
			expect(edges.right, `畫布文字「${entry.text}」右緣不應超出畫布`).toBeLessThanOrEqual(entry.canvasWidth);
		}

		// 場地表頭：scene-canvas.ts 先畫左對齊的場地標示（x = 16），緊接著畫右對齊的比分狀態（x = 畫布寬 − 16），
		// 兩段在同一行，左段右緣必須在右段左緣之前，否則英文較長時會互相重疊
		const courtLabels = new Set(Array.from({ length: 8 }, (_, index) => tScene("court", { number: index + 1 })));
		let checkedCourtHeaders = 0;
		log.forEach((entry, index) => {
			if (!courtLabels.has(entry.text)) {
				return;
			}
			const status = log[index + 1];
			expect(entry.align, `場地標示「${entry.text}」應左對齊`).toBe("left");
			expect(status?.align, `場地標示「${entry.text}」之後應為右對齊的比分狀態`).toBe("right");
			const labelEdges = horizontalEdges(entry);
			const statusEdges = horizontalEdges(status);
			expect(
				labelEdges.right,
				`場地標示「${entry.text}」右緣應在比分狀態「${status.text}」左緣之前`,
			).toBeLessThan(statusEdges.left);
			checkedCourtHeaders += 1;
		});
		expect(checkedCourtHeaders, "至少檢查到一個場地表頭").toBeGreaterThan(0);

		await page.emulateMedia({ media: "print" });
		const sheet = page.locator('[data-print="sheet"]');
		await expect(sheet).toBeVisible();
		await expect(sheet.getByText(tLabels("court", { number: 1 }), { exact: true })).toBeVisible();
		await expect(sheet.getByText(tLabels("team.teamA"), { exact: true }).first()).toBeVisible();
	});

	test("英文語系分享的對戰文字為英文且附英文頁網址", async ({ page }) => {
		await seedRoster(page);
		await page.addInitScript(() => {
			const texts: string[] = [];
			(window as unknown as { __sharedTexts: string[] }).__sharedTexts = texts;
			Object.defineProperty(Navigator.prototype, "share", {
				configurable: true,
				value: async (data: ShareData) => {
					texts.push(data.text ?? "");
				},
			});
		});
		await page.goto("/en/matchmaker");
		await page.getByRole("button", { name: en.matchStage.controls.generate, exact: true }).click();

		await page.getByRole("button", { name: en.matchmakerExport.shareText, exact: true }).click();

		const readTexts = () =>
			page.evaluate(() => (window as unknown as { __sharedTexts: string[] }).__sharedTexts);
		await expect.poll(async () => (await readTexts()).length).toBe(1);
		const [text] = await readTexts();
		expect(text.split("\n")[0]).toBe(tScene("title", { round: 1, format: "singles" }));
		expect(text).not.toMatch(CJK_PATTERN);
		expect(text.endsWith(`${SITE_ORIGIN}/en/matchmaker`)).toBe(true);
	});
});

test.describe("英文語系的翻譯範圍", () => {
	test("歷史、統計與資料頁的翻譯只序列化進對戰分配區段的頁面", async ({ request }) => {
		const samples = [en.matchmakerData.json.title, en.matchmakerHistory.range.lastMonth];

		const home = await request.get("/en");
		expect(home.status()).toBe(200);
		const homeHtml = await home.text();
		for (const sample of samples) {
			expect(homeHtml, `/en 不應含 ${sample}`).not.toContain(sample);
		}

		const history = await request.get("/en/matchmaker/history");
		expect(history.status()).toBe(200);
		const historyHtml = await history.text();
		for (const sample of samples) {
			expect(historyHtml, `/en/matchmaker/history 應含 ${sample}`).toContain(sample);
		}
	});
});
