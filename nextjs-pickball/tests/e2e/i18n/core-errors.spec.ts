import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";

// 核心錯誤訊息的語系呈現。種資料沿用 match-stage.spec.ts 的做法：以 addInitScript 在頁面
// script 執行前寫入 localStorage（名單與回合 key 見 lib/matchmaker/storage-keys.ts）。
// 選擇器只靠 data-testid 與 button[type=submit]，不依賴按鈕文字，按鈕翻譯後本檔不必跟著改。

const ROSTER_STORAGE_KEY = "matchmaker:roster:v1";
const ROUND_STORAGE_KEY = "matchmaker:round:v1";
const MATCH_ID = "e2e-match-1";
const CREATED_AT = "2026-01-01T00:00:00.000Z";

function buildTestPlayer(index: number) {
	return {
		id: `e2e-player-${index}`,
		name: `測試員${index}`,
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

// 一場尚未完成的單打：兩位參賽者的名單加上與之對應的回合
async function seedPendingSinglesMatch(page: Page): Promise<void> {
	const players = [buildTestPlayer(1), buildTestPlayer(2)];
	const round = {
		roundNumber: 1,
		createdAt: CREATED_AT,
		format: "singles",
		courtCount: 1,
		targetScore: 11,
		matches: [
			{
				id: MATCH_ID,
				courtNumber: 1,
				format: "singles",
				teams: [
					{ playerIds: [players[0].id], rating: 5 },
					{ playerIds: [players[1].id], rating: 5 },
				],
				status: "pending",
				scores: null,
				winner: null,
				completedAt: null,
				playerRatings: players.map((player) => ({ playerId: player.id, before: 5, after: null })),
			},
		],
		restingPlayerIds: [],
		seenSignatures: { teammateKeys: [], opponentKeys: [], fullMatchKeys: [] },
		timer: null,
	};
	await page.addInitScript(
		({ rosterKey, rosterValue, roundKey, roundValue }) => {
			window.localStorage.setItem(rosterKey, rosterValue);
			window.localStorage.setItem(roundKey, roundValue);
		},
		{
			rosterKey: ROSTER_STORAGE_KEY,
			rosterValue: JSON.stringify({ version: 1, players }),
			roundKey: ROUND_STORAGE_KEY,
			roundValue: JSON.stringify({ version: 1, round }),
		},
	);
}

// 不填比分直接送出，斷言該場比分輸入區內的錯誤提示為預期文字
async function submitBlankScore(page: Page, path: string, expectedMessage: string): Promise<void> {
	await seedPendingSinglesMatch(page);
	await page.goto(path);

	const scoreEntry = page.locator(`[data-testid="court-${MATCH_ID}-score-entry"]`);
	await expect(scoreEntry).toBeVisible();
	const submit = scoreEntry.locator("button[type=submit]");
	const alert = scoreEntry.getByRole("alert");

	// hydration 前的點擊會變成原生表單送出而重新載入頁面，重試直到事件處理器接上為止
	await expect(async () => {
		await submit.click();
		await expect(alert).toHaveText(expectedMessage, { timeout: 1000 });
	}).toPass();
}

test.describe("核心錯誤訊息的語系", () => {
	test("英文對戰頁送出空白比分顯示英文錯誤，中文對戰頁不變", async ({ page }) => {
		expect(en.errors.score.emptyField).not.toMatch(CJK_PATTERN);

		await submitBlankScore(page, "/en/matchmaker", en.errors.score.emptyField);
		await submitBlankScore(page, "/matchmaker", zhTW.errors.score.emptyField);
	});

	test("errors 翻譯只序列化進對戰分配區段的頁面", async ({ request }) => {
		const home = await request.get("/en");
		expect(home.status()).toBe(200);
		expect(await home.text(), "/en 不應含 errors 翻譯").not.toContain(en.errors.score.emptyField);

		const matchmaker = await request.get("/en/matchmaker");
		expect(matchmaker.status()).toBe(200);
		expect(await matchmaker.text(), "/en/matchmaker 應含 errors 翻譯").toContain(
			en.errors.score.emptyField,
		);
	});
});
