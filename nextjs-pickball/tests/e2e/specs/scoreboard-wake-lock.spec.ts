import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { createTranslator } from "next-intl";

import zh from "@/messages/zh-TW.json";

// /scoreboard 計分進行中的螢幕常亮驗收。
// headless 瀏覽器看不到螢幕是否真的保持常亮，能觀察的只有「何時呼叫 Wake Lock API」與「失敗時頁面不壞」，
// 所以以 addInitScript 在頁面 script 執行前換上假的 navigator.wakeLock 並記錄呼叫。
//
// 開發模式下 React Strict Mode 會讓 effect「掛載→清除→再掛載」，申請次數因此可能多於 1 次；
// 持有與否一律以「持有中的 sentinel 數」（active）判定，申請紀錄只斷言「至少 1 次且參數皆為 screen」。
// 等待一律以 expect.poll 讀探針或可見性斷言，不使用 waitForTimeout。

// 已知的 dev-only 噪音，不視為本測試的失敗（沿用 match-stage.spec.ts 的既有記憶：
// Turbopack 的 HMR client 與 Next 內建 global-error boundary 是背景延遲載入的 chunk，
// 高並發 E2E 下偶爾被下一次 page.goto() 中斷，已證實只在 WebKit engine 出現、
// production 下重現 0 次，與頁面本身的產品邏輯無關）。
const KNOWN_DEV_ONLY_NOISE = /ChunkLoadError.*(hmr-client|global-error)/;

type ProbeMode = "record" | "unsupported" | "reject";

interface WakeLockProbe {
	requests: string[];
	active: number;
	// 每筆未處理 rejection 的原因文字，在 Node 端以 KNOWN_DEV_ONLY_NOISE 過濾後才斷言
	rejections: string[];
}

// ICU 壞掉或缺 key 時 createTranslator 預設回傳 key 路徑，頁面也會顯示同一個 key 路徑，斷言會空洞通過；
// 所以遇錯一律拋出
const tPanel = createTranslator({
	locale: "zh-TW",
	messages: zh,
	namespace: "scoreboard",
	onError: (error) => {
		throw error;
	},
});

// 在頁面 script 執行前安裝探針。換掉 Navigator.prototype 上的 wakeLock，
// 實例上若另有定義的瀏覽器不在此列；若某瀏覽器探針沒生效，屬測試基礎建設問題。
async function installWakeLockProbe(page: Page, mode: ProbeMode): Promise<void> {
	await page.addInitScript((probeMode: ProbeMode) => {
		const probe: WakeLockProbe = { requests: [], active: 0, rejections: [] };
		(window as unknown as { __wakeLockProbe: WakeLockProbe }).__wakeLockProbe = probe;

		// 申請被拒時若產品程式沒接住，會以未處理的 rejection 浮出，這裡記錄原因以便斷言沒有非噪音的項目。
		// 第一行一律是 String(reason)（Error 會得到「名稱: 訊息」）：Firefox 與 WebKit 的 error.stack
		// 只有呼叫框架、不含名稱與訊息，只記 stack 的話噪音在這兩個引擎濾不掉；stack 接在後面僅供失敗時診斷。
		// 過濾用的 regex 只在 Node 端，頁面內不另寫一份。
		window.addEventListener("unhandledrejection", (event) => {
			let text: string;
			try {
				text = String(event.reason);
			} catch {
				// 例如沒有原型的物件無法轉成字串；監聽器自己不能拋錯
				text = "[unstringifiable rejection]";
			}
			try {
				const stack: unknown = event.reason?.stack;
				if (typeof stack === "string" && stack !== "") text += `\n${stack}`;
			} catch {
				// 取 stack 失敗就只留第一行
			}
			probe.rejections.push(text);
		});

		const fake =
			probeMode === "unsupported"
				? undefined
				: {
						request(type: string): Promise<unknown> {
							probe.requests.push(type);
							if (probeMode === "reject") {
								return Promise.reject(
									new DOMException("denied by e2e probe", "NotAllowedError"),
								);
							}
							probe.active += 1;
							const sentinel = new EventTarget() as EventTarget & {
								release: () => Promise<void>;
							};
							let released = false;
							sentinel.release = () => {
								// 只有第一次釋放才扣數，重複呼叫不應讓持有數變負
								if (!released) {
									released = true;
									probe.active -= 1;
								}
								return Promise.resolve();
							};
							return Promise.resolve(sentinel);
						},
					};

		Object.defineProperty(Navigator.prototype, "wakeLock", {
			configurable: true,
			get: () => fake,
		});
	}, mode);
}

async function readProbe(page: Page): Promise<WakeLockProbe> {
	return page.evaluate(() => {
		const probe = (window as unknown as { __wakeLockProbe: WakeLockProbe }).__wakeLockProbe;
		return { requests: [...probe.requests], active: probe.active, rejections: [...probe.rejections] };
	});
}

// 與 pageerror 套用同一個噪音過濾；非噪音的 rejection 原因會原樣留在清單中，讓失敗訊息直接列出
function unexpectedRejections(probe: WakeLockProbe): string[] {
	return probe.rejections.filter((reason) => !KNOWN_DEV_ONLY_NOISE.test(reason));
}

function collectPageErrors(page: Page): string[] {
	const errors: string[] = [];
	page.on("pageerror", (error) => {
		if (KNOWN_DEV_ONLY_NOISE.test(error.message)) return;
		errors.push(error.message);
	});
	return errors;
}

async function winRallyForUs(page: Page, currentScore: number): Promise<void> {
	await page
		.getByRole("button", { name: tPanel("panel.winRallyLabel", { team: "us", score: currentScore }) })
		.click();
}

test.describe("/scoreboard 螢幕常亮", () => {
	test("計分進行中持有螢幕常亮，重置比賽後釋放", async ({ page }) => {
		const pageErrors = collectPageErrors(page);
		await installWakeLockProbe(page, "record");
		await page.goto("/scoreboard");

		// 尚未計分時不該申請
		await expect(
			page.getByRole("button", { name: tPanel("panel.winRallyLabel", { team: "us", score: 0 }) }),
		).toBeVisible();
		expect((await readProbe(page)).requests).toHaveLength(0);

		await winRallyForUs(page, 0);
		await expect.poll(async () => (await readProbe(page)).active).toBe(1);
		const afterWin = await readProbe(page);
		expect(afterWin.requests.length).toBeGreaterThanOrEqual(1);
		expect(afterWin.requests.every((type) => type === "screen")).toBe(true);

		await page.getByRole("button", { name: zh.scoreboard.actions.resetLabel }).click();
		const alert = page.getByRole("alertdialog");
		await expect(alert).toBeVisible();
		await alert.getByRole("button", { name: zh.scoreboard.resetDialog.confirm }).click();
		await expect(alert).toBeHidden();
		await expect.poll(async () => (await readProbe(page)).active).toBe(0);

		expect(pageErrors).toEqual([]);
		expect(unexpectedRejections(await readProbe(page))).toEqual([]);
	});

	test("瀏覽器不支援螢幕常亮時計分照常且頁面無錯誤", async ({ page }) => {
		const pageErrors = collectPageErrors(page);
		await installWakeLockProbe(page, "unsupported");
		await page.goto("/scoreboard");

		await winRallyForUs(page, 0);
		await winRallyForUs(page, 1);
		await expect(
			page.getByLabel(tPanel("panel.scoreLabel", { team: "us", score: 2 })),
		).toBeVisible();

		expect(pageErrors).toEqual([]);
		expect(unexpectedRejections(await readProbe(page))).toEqual([]);
	});

	test("螢幕常亮申請被拒時計分照常且頁面無錯誤", async ({ page }) => {
		const pageErrors = collectPageErrors(page);
		await installWakeLockProbe(page, "reject");
		await page.goto("/scoreboard");

		await winRallyForUs(page, 0);
		await winRallyForUs(page, 1);
		await expect(
			page.getByLabel(tPanel("panel.scoreLabel", { team: "us", score: 2 })),
		).toBeVisible();
		await expect.poll(async () => (await readProbe(page)).requests.length).toBeGreaterThanOrEqual(1);

		expect(pageErrors).toEqual([]);
		expect(unexpectedRejections(await readProbe(page))).toEqual([]);
	});
});
