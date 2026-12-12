import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import zhTW from "@/messages/zh-TW.json";

// 訪客不得看到分享即時看板的入口，看板頁在沒有分享碼時不得發出任何請求。
// 本檔不帶 storageState，確保以訪客身分執行；需要登入態的情境在 user-data/live-board.spec.ts。
//
// 種資料沿用 match-stage.spec.ts 的做法：以 addInitScript 在頁面 script 執行前寫入名單，
// 回合則由 UI 操作產生。姓名一律用英文字母，讓本檔字串字面量不含中日韓字元。

const ROSTER_STORAGE_KEY = "matchmaker:roster:v1";
const BOARD_API_PATH = "/api/live-board";
const LIVE_SHARE_API_PATH = "/api/matchmaker/live-share";

function buildTestPlayer(index: number) {
	return {
		id: `e2e-live-guest-${index}`,
		name: `Guest Player ${index}`,
		gender: "other" as const,
		colorFrom: "#4f46e5",
		colorTo: "#818cf8",
		rating: 5,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-01-01T00:00:00.000Z",
	};
}

async function seedRoster(page: Page, count: number): Promise<void> {
	const players = Array.from({ length: count }, (_, i) => buildTestPlayer(i + 1));
	await page.addInitScript(
		({ key, value }) => {
			window.localStorage.setItem(key, value);
		},
		{ key: ROSTER_STORAGE_KEY, value: JSON.stringify({ version: 1, players }) },
	);
}

// 只記錄打到指定路徑的請求，路徑以 pathname 比對，不受查詢字串影響
function trackRequests(page: Page, pathPrefix: string): string[] {
	const hits: string[] = [];
	page.on("request", (request) => {
		const { pathname } = new URL(request.url());
		if (pathname.startsWith(pathPrefix)) {
			hits.push(`${request.method()} ${pathname}`);
		}
	});
	return hits;
}

test.describe("即時看板（訪客）", () => {
	test("沒有分享碼的看板頁顯示連結無法使用且帶 noindex", async ({ page }) => {
		const boardRequests = trackRequests(page, BOARD_API_PATH);

		await page.goto("/live");

		await expect(
			page.getByRole("heading", { level: 1, name: zhTW.liveBoard.unavailableTitle }),
		).toBeVisible();
		await expect(page.getByText(zhTW.liveBoard.unavailableBody)).toBeVisible();
		await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
		await expect(page.locator('meta[name="referrer"]')).toHaveAttribute("content", "no-referrer");
		// 沒有分享碼就不該讀取：連結失效的畫面是由前端直接判定，不是伺服器回的
		expect(boardRequests).toEqual([]);
	});

	test("訪客的對戰頁不顯示分享即時看板入口", async ({ page }) => {
		const shareRequests = trackRequests(page, LIVE_SHARE_API_PATH);
		await seedRoster(page, 4);

		await page.goto("/matchmaker");
		await page.getByRole("button", { name: zhTW.matchStage.controls.generate }).click();
		await expect(page.getByTestId("match-stage-courts")).toBeVisible();
		// 訪客的 session 回應是非同步的：等網路靜止再斷言，才不會在入口尚未有機會渲染時空洞通過
		await page.waitForLoadState("networkidle");

		await expect(
			page.getByRole("button", { name: zhTW.matchStage.liveShare.trigger }),
		).toHaveCount(0);
		expect(shareRequests).toEqual([]);
	});
});
