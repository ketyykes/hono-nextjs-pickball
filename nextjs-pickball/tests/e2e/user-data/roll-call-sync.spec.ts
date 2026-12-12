import { existsSync } from "node:fs";
import { test, expect } from "@playwright/test";
import type { Page, Response } from "@playwright/test";
import { createTranslator } from "next-intl";

import { ROSTER_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import zh from "@/messages/zh-TW.json";
import { AUTH_SKIP_REASON, storageStatePath } from "../helpers/storage-state";
import { clearTestAccountUserData, expectedUserHeaders } from "../helpers/user-data";

// 登入時的接龍點名以雲端為準：確認後每筆變更各送一個 PUT，不走 /import。
// 所有等待都以請求完成或 data-sync-status 為依據，不用固定延遲。
// 名字一律用英文字母；文案取自 messages/zh-TW.json，帶參數者以 createTranslator 渲染。

const PLAYERS_PAGE = "/matchmaker/players";
const MATCHMAKER_PAGE = "/matchmaker";
const PLAYERS_API = "/api/matchmaker/players";
const SYNCED = '[data-sync-status="synced"]';
const NEW_NAME = "Dana";

test.use({ storageState: storageStatePath });
test.skip(() => !existsSync(storageStatePath), AUTH_SKIP_REASON);

test.beforeEach(() => {
	clearTestAccountUserData();
});

// 缺 key 或 ICU 參數時 createTranslator 預設回傳 key 路徑，斷言會空洞通過，所以遇錯一律拋出
const tPlayers = createTranslator({
	locale: "zh-TW",
	messages: zh,
	namespace: "players",
	onError: (error) => {
		throw error;
	},
});
const rollCall = zh.players.rollCall;

interface CloudPlayer {
	id: string;
	name: string;
	gender: "other";
	colorFrom: string;
	colorTo: string;
	rating: number;
	restCount: number;
	gamesPlayed: number;
	isActive: boolean;
	createdAt: string;
}

function buildPlayer(
	id: string,
	name: string,
	options: { isActive?: boolean; restCount: number },
): CloudPlayer {
	return {
		id,
		name,
		gender: "other",
		colorFrom: "#4f46e5",
		colorTo: "#818cf8",
		rating: 5,
		restCount: options.restCount,
		gamesPlayed: 0,
		isActive: options.isActive ?? true,
		createdAt: "2026-01-01T00:00:00.000Z",
	};
}

// 準備雲端資料走 API 而非 UI：比逐一開 Dialog 快且穩。
// page.request 與頁面共用同一份 storage state 的 cookie，等同已登入的同一位使用者
async function seedCloudPlayers(page: Page, players: CloudPlayer[]) {
	for (const player of players) {
		const response = await page.request.put(`${PLAYERS_API}/${player.id}`, {
			data: { data: player, version: 0 },
			headers: await expectedUserHeaders(page.request),
		});
		expect(response.ok(), `種入雲端參賽者 ${player.id} 失敗：${response.status()}`).toBe(true);
	}
}

async function fetchCloudPlayers(page: Page): Promise<CloudPlayer[]> {
	const response = await page.request.get(PLAYERS_API, {
		headers: await expectedUserHeaders(page.request),
	});
	expect(response.ok()).toBe(true);
	const body = (await response.json()) as { items: { data: CloudPlayer }[] };
	return body.items.map((item) => item.data);
}

function isPlayerPut(response: Response) {
	return response.url().includes(`${PLAYERS_API}/`) && response.request().method() === "PUT";
}

async function readLocalRoster(page: Page) {
	return page.evaluate((key) => window.localStorage.getItem(key), ROSTER_STORAGE_KEY);
}

function playerCard(page: Page, name: string) {
	return page.locator('[data-slot="card"]').filter({ has: page.getByText(name, { exact: true }) });
}

test.describe("接龍點名雲端同步", () => {
	test("登入時貼上接龍點名後雲端名單依比對結果更新", async ({ page }) => {
		// 雲端三位：Amy 出場中、Ben 暫停、Cara 出場中（休息次數各不相同）
		await seedCloudPlayers(page, [
			buildPlayer("rc-amy", "Amy", { restCount: 3 }),
			buildPlayer("rc-ben", "Ben", { isActive: false, restCount: 1 }),
			buildPlayer("rc-cara", "Cara", { restCount: 5 }),
		]);
		// 本機訪客時期的名單：雲端模式點名不得改動它。
		// 要先落在同源頁面才能寫 localStorage；本機 hook 在雲端模式仍會 mount 並正規化寫回，
		// 所以等 synced 之後才讀一次當基準
		await page.goto(MATCHMAKER_PAGE);
		await page.evaluate(
			({ key, value }) => window.localStorage.setItem(key, value),
			{
				key: ROSTER_STORAGE_KEY,
				value: JSON.stringify({
					version: 1,
					players: [buildPlayer("rc-guest", "Guest", { restCount: 0 })],
				}),
			},
		);

		await page.goto(PLAYERS_PAGE);
		await expect(page.locator(SYNCED)).toBeVisible();
		await expect(page.getByText(tPlayers("page.count", { count: 3 }), { exact: true })).toBeVisible();
		await expect(playerCard(page, "Ben").getByText(zh.players.card.sittingOut, { exact: true })).toBeVisible();
		const localBefore = await readLocalRoster(page);
		expect(localBefore).not.toBeNull();

		// 預覽：Amy、Ben（恢復出場）到場，Cara 未到，Dana 是新名字
		await page.getByRole("button", { name: rollCall.trigger, exact: true }).click();
		const dialog = page.getByRole("dialog", { name: rollCall.title, exact: true });
		await expect(dialog).toBeVisible();
		await dialog
			.getByRole("textbox", { name: rollCall.textLabel, exact: true })
			.fill(`1. Amy\n2. Ben\n3. ${NEW_NAME}`);
		await dialog.getByRole("button", { name: rollCall.preview, exact: true }).click();
		await expect(dialog.getByRole("heading", { name: tPlayers("rollCall.presentHeading", { count: 2 }) })).toBeVisible();
		await expect(dialog.getByText(rollCall.restoreTag, { exact: true })).toBeVisible();
		await expect(dialog.getByRole("heading", { name: tPlayers("rollCall.absentHeading", { count: 1 }) })).toBeVisible();
		await expect(dialog.getByRole("heading", { name: tPlayers("rollCall.newHeading", { count: 1 }) })).toBeVisible();
		await expect(dialog.getByRole("checkbox", { name: NEW_NAME, exact: true })).toBeChecked();

		// 確認：先註冊監聽再點擊，等三筆 PUT 都成功回應；全程不得呼叫 /import
		const putResponses: Response[] = [];
		const importRequests: string[] = [];
		page.on("response", (response) => {
			if (isPlayerPut(response) && response.ok()) putResponses.push(response);
		});
		page.on("request", (request) => {
			if (request.url().includes(`${PLAYERS_API}/import`)) importRequests.push(request.url());
		});
		await dialog.getByRole("button", { name: rollCall.confirm, exact: true }).click();
		await expect(dialog).toBeHidden();
		await expect.poll(() => putResponses.length).toBe(3);
		await expect(page.locator(SYNCED)).toBeVisible();
		expect(importRequests).toEqual([]);

		const putPaths = putResponses.map((response) => new URL(response.url()).pathname);
		expect(putPaths.filter((path) => path.endsWith("/rc-ben"))).toHaveLength(1);
		expect(putPaths.filter((path) => path.endsWith("/rc-cara"))).toHaveLength(1);
		expect(putPaths.filter((path) => !/\/rc-(ben|cara)$/.test(path))).toHaveLength(1);
		expect(putPaths.some((path) => path.endsWith("/rc-amy"))).toBe(false);

		// 重新整理後由雲端還原，與預覽一致
		await page.reload();
		await expect(page.locator(SYNCED)).toBeVisible();
		await expect(page.getByText(tPlayers("page.count", { count: 4 }), { exact: true })).toBeVisible();
		await expect(playerCard(page, NEW_NAME)).toBeVisible();
		await expect(playerCard(page, "Ben").getByText(zh.players.card.sittingOut, { exact: true })).toHaveCount(0);
		await expect(playerCard(page, "Cara").getByText(zh.players.card.sittingOut, { exact: true })).toBeVisible();
		await expect(playerCard(page, "Amy").getByText(zh.players.card.sittingOut, { exact: true })).toHaveCount(0);

		// 休息次數：Ben 取持續出場的 Amy（3）；Dana 取確認後出場中者的最小值（3）；Cara 暫停但不改次數
		const cloud = new Map((await fetchCloudPlayers(page)).map((player) => [player.name, player]));
		expect(cloud.size).toBe(4);
		expect(cloud.get("Amy")).toMatchObject({ isActive: true, restCount: 3 });
		expect(cloud.get("Ben")).toMatchObject({ isActive: true, restCount: 3 });
		expect(cloud.get("Cara")).toMatchObject({ isActive: false, restCount: 5 });
		expect(cloud.get(NEW_NAME)).toMatchObject({ isActive: true, gender: "other", rating: 3, restCount: 3 });

		// 雲端模式不寫本機名單
		expect(await readLocalRoster(page)).toBe(localBefore);
	});
});
