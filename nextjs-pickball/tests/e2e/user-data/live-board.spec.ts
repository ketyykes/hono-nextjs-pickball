import { existsSync } from "node:fs";
import { test, expect, type Browser, type BrowserContext, type Page, type Request } from "@playwright/test";
import { AUTH_SKIP_REASON, storageStatePath } from "../helpers/storage-state";
import { clearTestAccountUserData, expectedUserHeaders } from "../helpers/user-data";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";

// 主持人在對戰頁建立分享，未登入的 context 開啟看板頁。所有等待都以 response 或可見性為依據，
// 不用固定延遲；看板每 10 秒輪詢一次，等待看板變化的逾時取 15 秒（一個輪詢週期加上請求時間）。
// 姓名一律用英文字母：本檔字串字面量不含中日韓字元，文案全部取自翻譯檔。

const MATCHMAKER_PAGE = "/matchmaker";
const PLAYERS_API = "/api/matchmaker/players";
const ROUND_API = "/api/matchmaker/round";
const SHARE_API = "/api/matchmaker/live-share";
const BOARD_API = "/api/live-board";
const SYNCED = '[data-sync-status="synced"]';
const POLL_TIMEOUT = 15_000;
// 強度分數取互不相同的非整數，數值比對才不會與序號、場地號或比分相撞
const DISTINCT_RATINGS = [2.37, 3.18, 4.81, 5.06] as const;
const ZH_NAMES = ["Alice Board", "Brian Board", "Cindy Board", "Derek Board"] as const;
const EN_NAMES = ["Amy Live", "Ben Live", "Cara Live", "Dan Live"] as const;

// 公開 API 回應不得出現的鍵名。與核心 live-board 測試、後端 live-board-public 測試的清單逐字相同，
// 刻意寫死在測試檔內、不從實作匯入：實作若漏改白名單，這裡才抓得到。
const FORBIDDEN_KEYS = [
	"rating",
	"restCount",
	"id",
	"gender",
	"gamesPlayed",
	"isActive",
	"createdAt",
	"completedAt",
	"doublesComposition",
	"playerRatings",
	"targetScore",
	"scoringMode",
	"timer",
	"seenSignatures",
	"format",
	"userId",
	"email",
	"tokenHash",
	"token_hash",
] as const;

function collectKeys(value: unknown, keys: Set<string> = new Set()): Set<string> {
	if (Array.isArray(value)) {
		for (const item of value) collectKeys(item, keys);
	} else if (typeof value === "object" && value !== null) {
		for (const [key, inner] of Object.entries(value)) {
			keys.add(key);
			collectKeys(inner, keys);
		}
	}
	return keys;
}

test.use({ storageState: storageStatePath });
test.skip(() => !existsSync(storageStatePath), AUTH_SKIP_REASON);

test.beforeEach(() => {
	clearTestAccountUserData();
});

function fill(template: string, values: Record<string, string | number>): string {
	return Object.entries(values).reduce(
		(text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
		template,
	);
}

function buildPlayer(index: number, name: string, rating: number) {
	return {
		id: `live-board-p${index}`,
		name,
		gender: "other" as const,
		colorFrom: "#4f46e5",
		colorTo: "#818cf8",
		rating,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-01-01T00:00:00.000Z",
	};
}

// 準備雲端名單走 API 而非 UI；page.request 與頁面共用同一份 storage state 的 cookie
async function seedCloudPlayers(
	page: Page,
	names: readonly string[],
	ratings: readonly number[] = [3, 3, 3, 3],
) {
	for (const [offset, name] of names.entries()) {
		const player = buildPlayer(offset + 1, name, ratings[offset]);
		const response = await page.request.put(`${PLAYERS_API}/${player.id}`, {
			data: { data: player, version: 0 },
			headers: await expectedUserHeaders(page.request),
		});
		expect(response.ok(), `seeding cloud player ${player.id} failed: ${response.status()}`).toBe(true);
	}
}

function isRoundPut(response: { url(): string; request(): { method(): string } }) {
	return response.url().endsWith(ROUND_API) && response.request().method() === "PUT";
}

// 開啟對戰頁、等雲端資料載入完成後按「產生本輪對戰」，並等回合 PUT 完成。
// 第二次以後（頁面已開著）不重新導覽，直接再按一次。
async function generateRound(page: Page, options: { navigate: boolean }) {
	if (options.navigate) {
		await page.goto(MATCHMAKER_PAGE);
	}
	await expect(page.locator(SYNCED)).toBeVisible();
	await Promise.all([
		page.waitForResponse((response) => isRoundPut(response) && response.ok()),
		page.getByRole("button", { name: zhTW.matchStage.controls.generate }).click(),
	]);
	await expect(page.locator(SYNCED)).toBeVisible();
}

// 開啟分享對話框、確認公開範圍說明先於建立出現，再建立連結；回傳對話框顯示的看板網址
async function createShare(page: Page) {
	const copy = zhTW.matchStage.liveShare;
	await page.getByRole("button", { name: copy.trigger }).click();
	const dialog = page.getByRole("dialog", { name: copy.title });
	await expect(dialog.getByText(copy.privacyBody)).toBeVisible();
	await Promise.all([
		page.waitForResponse(
			(response) =>
				response.url().endsWith(SHARE_API) && response.request().method() === "POST" && response.ok(),
		),
		dialog.getByRole("button", { name: copy.create }).click(),
	]);
	const url = await dialog.getByRole("textbox", { name: copy.linkLabel, exact: true }).inputValue();
	return { dialog, url };
}

// 看板頁用的未登入 context：不帶任何 cookie，也不沿用主持人的 storage state
async function newGuestContext(browser: Browser): Promise<BrowserContext> {
	return browser.newContext({ storageState: { cookies: [], origins: [] } });
}

function trackBoardRequests(page: Page): Request[] {
	const requests: Request[] = [];
	page.on("request", (request) => {
		if (new URL(request.url()).pathname === BOARD_API) {
			requests.push(request);
		}
	});
	return requests;
}

function courtRegion(page: Page, number: number) {
	return page.getByRole("region", { name: fill(zhTW.liveBoard.courtTitle, { number }) });
}

async function closeDialog(page: Page, dialogName: string) {
	await page.keyboard.press("Escape");
	await expect(page.getByRole("dialog", { name: dialogName })).toBeHidden();
}

test.describe("即時看板（登入的主持人與未登入的看板）", () => {
	test("主持人建立分享後未登入的裝置看得到本輪對戰", async ({ page, browser }) => {
		await seedCloudPlayers(page, ZH_NAMES);
		await generateRound(page, { navigate: true });
		const { url } = await createShare(page);

		const guest = await newGuestContext(browser);
		try {
			const guestPage = await guest.newPage();
			const boardRequests = trackBoardRequests(guestPage);
			await guestPage.goto(url);

			await expect(
				guestPage.getByRole("heading", { name: fill(zhTW.liveBoard.roundTitle, { roundNumber: 1 }) }),
			).toBeVisible({ timeout: POLL_TIMEOUT });
			const court = courtRegion(guestPage, 1);
			await expect(court).toBeVisible();
			const resting = guestPage.getByRole("region", { name: zhTW.liveBoard.restingTitle });
			await expect(resting).toBeVisible();

			// 四位參賽者不是在場地上就是在休息名單上，且至少有兩位在場地上
			const courtText = await court.innerText();
			const restingText = await resting.innerText();
			for (const name of ZH_NAMES) {
				expect(`${courtText}\n${restingText}`, `board should list ${name}`).toContain(name);
			}
			expect(ZH_NAMES.filter((name) => courtText.includes(name)).length).toBeGreaterThanOrEqual(2);

			// 看板頁的請求不得帶主持人的身分：沒有 cookie，也沒有預期帳號標頭
			expect(boardRequests.length).toBeGreaterThan(0);
			for (const request of boardRequests) {
				expect(request.method()).toBe("POST");
				const headers = await request.allHeaders();
				expect(headers.cookie).toBeUndefined();
				expect(headers["x-expected-user-id"]).toBeUndefined();
			}
			expect(await guest.cookies()).toEqual([]);
		} finally {
			await guest.close();
		}
	});

	test("主持人產生新一輪後看板在一個輪詢週期內更新", async ({ page, browser }) => {
		test.setTimeout(90_000);
		await seedCloudPlayers(page, ZH_NAMES);
		await generateRound(page, { navigate: true });
		const { url } = await createShare(page);

		const guest = await newGuestContext(browser);
		try {
			const guestPage = await guest.newPage();
			await guestPage.goto(url);
			const roundOne = guestPage.getByRole("heading", { name: fill(zhTW.liveBoard.roundTitle, { roundNumber: 1 }) });
			await expect(roundOne).toBeVisible({ timeout: POLL_TIMEOUT });

			await closeDialog(page, zhTW.matchStage.liveShare.title);
			await generateRound(page, { navigate: false });

			await expect(
				guestPage.getByRole("heading", { name: fill(zhTW.liveBoard.roundTitle, { roundNumber: 2 }) }),
			).toBeVisible({ timeout: POLL_TIMEOUT });
			await expect(roundOne).toHaveCount(0);
		} finally {
			await guest.close();
		}
	});

	test("在看板選出自己後顯示本輪狀況，重新整理仍保留且不送出名字", async ({ page, browser }) => {
		await seedCloudPlayers(page, ZH_NAMES);
		await generateRound(page, { navigate: true });
		const { url } = await createShare(page);

		const guest = await browser.newContext({
			storageState: { cookies: [], origins: [] },
			viewport: { width: 320, height: 640 },
		});
		try {
			const guestPage = await guest.newPage();
			const requests: Request[] = [];
			guestPage.on("request", (request) => requests.push(request));
			await guestPage.goto(url);

			const [myName] = ZH_NAMES;
			const picker = guestPage.getByRole("combobox", { name: zhTW.liveBoard.my.label });
			await picker.selectOption(myName, { timeout: POLL_TIMEOUT });
			const status = guestPage
				.locator("main")
				.getByRole("status")
				.filter({ hasNotText: zhTW.liveBoard.retrying });
			// 結論要與自己被標示的位置一致：四人一面場地時不是在場上就是在休息
			const myLabel = fill(zhTW.liveBoard.my.me, { name: myName });
			const resting = guestPage.getByRole("region", { name: zhTW.liveBoard.restingTitle });
			await expect(courtRegion(guestPage, 1).or(resting).getByText(myLabel, { exact: true })).toBeVisible();
			// 自動分配可能排出單打或雙打，以場上人數決定預期的句型
			const courtText = await courtRegion(guestPage, 1).innerText();
			const onCourtCount = ZH_NAMES.filter((name) => courtText.includes(name)).length;
			let template = zhTW.liveBoard.my.resting;
			if (courtText.includes(myLabel)) {
				expect([2, 4]).toContain(onCourtCount);
				template =
					onCourtCount === 2
						? zhTW.liveBoard.my.singles.split("{opponents}")[0]
						: zhTW.liveBoard.my.doubles.split("{partners}")[0];
			}
			await expect(status).toContainText(fill(template, { roundNumber: 1, courtNumber: 1 }));
			const statusText = await status.innerText();

			await guestPage.reload();
			await expect(picker).toHaveValue(myName, { timeout: POLL_TIMEOUT });
			await expect(status).toHaveText(statusText, { useInnerText: true });

			const width = await guestPage.evaluate(() => ({
				scroll: document.documentElement.scrollWidth,
				client: document.documentElement.clientWidth,
			}));
			expect(width.scroll).toBeLessThanOrEqual(width.client);
			expect(requests.filter((request) => new URL(request.url()).pathname === BOARD_API).length).toBeGreaterThanOrEqual(2);
			for (const request of requests) {
				expect(`${decodeURIComponent(request.url())} ${request.postData() ?? ""}`).not.toContain(myName);
			}
		} finally {
			await guest.close();
		}
	});

	test("撤銷分享後看板顯示連結無法使用", async ({ page, browser }) => {
		test.setTimeout(90_000);
		await seedCloudPlayers(page, ZH_NAMES);
		await generateRound(page, { navigate: true });
		const { dialog, url } = await createShare(page);

		const guest = await newGuestContext(browser);
		try {
			const guestPage = await guest.newPage();
			await guestPage.goto(url);
			await expect(courtRegion(guestPage, 1)).toBeVisible({ timeout: POLL_TIMEOUT });

			const copy = zhTW.matchStage.liveShare;
			await dialog.getByRole("button", { name: copy.stop }).click();
			const confirm = page.getByRole("alertdialog", { name: copy.stopTitle });
			await Promise.all([
				page.waitForResponse(
					(response) =>
						response.url().endsWith(SHARE_API) &&
						response.request().method() === "DELETE" &&
						response.ok(),
				),
				confirm.getByRole("button", { name: copy.stop }).click(),
			]);
			// 主持人這端回到未分享狀態，公開範圍說明重新出現
			await expect(dialog.getByRole("button", { name: copy.create })).toBeVisible();

			await expect(
				guestPage.getByRole("heading", { level: 1, name: zhTW.liveBoard.unavailableTitle }),
			).toBeVisible({ timeout: POLL_TIMEOUT });
			await expect(courtRegion(guestPage, 1)).toHaveCount(0);
		} finally {
			await guest.close();
		}
	});

	test("看板頁面 HTML 與公開 API 回應不含強度分數", async ({ page, browser }) => {
		await seedCloudPlayers(page, ZH_NAMES, DISTINCT_RATINGS);
		await generateRound(page, { navigate: true });
		const { url } = await createShare(page);

		// 強度字樣取自對戰頁的標籤文案（「{性別} · 強度 {rating}」的第二段），不寫死字面量
		const strengthLabel = zhTW.matchmakerLabels.playerSummary.split("·")[1]?.replace("{rating}", "").trim();
		expect(strengthLabel, "empty strength label would make the check below vacuous").toBeTruthy();

		const guest = await newGuestContext(browser);
		try {
			const guestPage = await guest.newPage();
			const apiResponse = guestPage.waitForResponse(
				(response) => new URL(response.url()).pathname === BOARD_API && response.request().method() === "POST",
			);
			const pageResponse = await guestPage.goto(url);
			const rawHtml = (await pageResponse?.text()) ?? "";
			const api = await apiResponse;
			expect(api.status()).toBe(200);
			const apiText = await api.text();

			await expect(courtRegion(guestPage, 1)).toBeVisible({ timeout: POLL_TIMEOUT });
			const renderedHtml = await guestPage.content();
			const visibleText = await guestPage.locator("body").innerText();
			expect(apiText.length).toBeGreaterThan(0);
			expect(rawHtml.length).toBeGreaterThan(0);

			const texts: [label: string, text: string][] = [
				["raw html", rawHtml],
				["rendered html", renderedHtml],
				["api response", apiText],
				["visible text", visibleText],
			];
			for (const [label, text] of texts) {
				for (const rating of DISTINCT_RATINGS) {
					// 前後不得緊接數字或小數點，避免與無關的較長數字相撞
					const pattern = new RegExp(`(?<![\\d.])${String(rating).replace(".", "\\.")}(?!\\d)`);
					expect(text, `${label} must not contain rating ${rating}`).not.toMatch(pattern);
				}
				expect(text, `${label} must not contain a rating field`).not.toMatch(/\brating\b/i);
			}
			expect(visibleText).not.toContain(strengthLabel);

			// 文字比對之外再逐層掃描鍵名：欄位被改名或巢狀在深處時，數值與 rating 字樣掃描抓不到
			const apiKeys = collectKeys(JSON.parse(apiText));
			expect(apiKeys.size, "empty key set would make the check below vacuous").toBeGreaterThan(0);
			for (const forbidden of FORBIDDEN_KEYS) {
				expect(apiKeys.has(forbidden), `api response must not contain key ${forbidden}`).toBe(false);
			}
		} finally {
			await guest.close();
		}
	});

	test("英文看板頁顯示英文文案且不含中日韓字元", async ({ page, browser }) => {
		await seedCloudPlayers(page, EN_NAMES);
		await generateRound(page, { navigate: true });
		const { url } = await createShare(page);
		// 對話框給的是中文網址；分享碼在 fragment，英文頁只需換路徑
		const englishUrl = `${new URL(url).origin}/en/live${new URL(url).hash}`;

		const guest = await newGuestContext(browser);
		try {
			const guestPage = await guest.newPage();
			await guestPage.goto(englishUrl);

			await expect(guestPage.getByRole("heading", { level: 1, name: en.liveBoard.heading })).toBeVisible();
			await expect(guestPage).toHaveTitle(en.liveBoard.metaTitle);
			await expect(
				guestPage.getByRole("heading", { name: fill(en.liveBoard.roundTitle, { roundNumber: 1 }) }),
			).toBeVisible({ timeout: POLL_TIMEOUT });
			await expect(
				guestPage.getByRole("region", { name: fill(en.liveBoard.courtTitle, { number: 1 }) }),
			).toBeVisible();

			// 語系切換鈕上的語言名稱各以該語言書寫，不屬於看板頁的文案；取文字前暫時隱藏
			const visibleText = await guestPage.locator("body").evaluate((body: HTMLElement) => {
				const switchers = Array.from(body.querySelectorAll<HTMLElement>("[data-locale-switcher]"));
				const previous = switchers.map((element) => element.style.display);
				for (const element of switchers) element.style.display = "none";
				const text = body.innerText;
				switchers.forEach((element, index) => {
					element.style.display = previous[index];
				});
				return text;
			});
			expect(visibleText).not.toMatch(CJK_PATTERN);
			expect(await guestPage.title()).not.toMatch(CJK_PATTERN);
		} finally {
			await guest.close();
		}
	});

	test("主持人在手機尺寸按分享會送出看板連結，且對話框可捲到停止分享", async ({ page }) => {
		await seedCloudPlayers(page, ZH_NAMES);
		// 真的系統分享選單無法自動操作：換成記錄參數後回報「使用者取消」的替身，載入頁面前就要就位
		await page.addInitScript(() => {
			const calls: ShareData[] = [];
			Object.assign(window, { __shareCalls: calls });
			Object.defineProperty(Navigator.prototype, "share", {
				configurable: true,
				value: (data: ShareData) => {
					calls.push(data);
					return Promise.reject(new DOMException("", "AbortError"));
				},
			});
		});
		await generateRound(page, { navigate: true });
		const viewport = { width: 375, height: 667 };
		await page.setViewportSize(viewport);
		const { dialog, url } = await createShare(page);
		const copy = zhTW.matchStage.liveShare;

		const shareButton = dialog.getByRole("button", { name: copy.share, exact: true });
		await shareButton.click();
		await expect
			.poll(() => page.evaluate(() => (window as unknown as { __shareCalls: ShareData[] }).__shareCalls))
			.toEqual([{ url }]);
		// 取消不是失敗：按鈕恢復可按，且不顯示已複製或無法複製
		await expect(shareButton).toBeEnabled();
		await expect(dialog.getByRole("status")).toHaveText("");

		const stopButton = dialog.getByRole("button", { name: copy.stop, exact: true });
		await stopButton.scrollIntoViewIfNeeded();
		await expect(stopButton).toBeInViewport({ ratio: 1 });
		// 只捲動內文：捲到最下面時關閉鈕仍在原位
		await expect(dialog.getByRole("button", { name: zhTW.ui.dialog.close, exact: true })).toBeInViewport({ ratio: 1 });
		const box = await dialog.boundingBox();
		expect(box, "dialog should have a bounding box").not.toBeNull();
		expect(box!.y, "dialog top edge").toBeGreaterThanOrEqual(0);
		expect(box!.y + box!.height, "dialog bottom edge").toBeLessThanOrEqual(viewport.height);
	});
});
