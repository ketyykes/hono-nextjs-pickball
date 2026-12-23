import { existsSync } from "node:fs";
import { test, expect } from "@playwright/test";
import type { Page, Response } from "@playwright/test";

import { ROSTER_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import zh from "@/messages/zh-TW.json";
import { AUTH_SKIP_REASON, storageStatePath } from "../helpers/storage-state";
import { clearTestAccountUserData, expectedUserHeaders } from "../helpers/user-data";

// 登入時在對戰頁的空白狀態點名：名單與回合各有自己的送出佇列，回合可能先送達。
// 所有等待都以請求完成或 data-sync-status 為依據，不用固定延遲。名字一律用英文字母。

const MATCHMAKER_PAGE = "/matchmaker";
const PLAYERS_API = "/api/matchmaker/players";
const ROUND_API = "/api/matchmaker/round";
const SYNCED = '[data-sync-status="synced"]';
const NAMES = ["Amy", "Ben", "Cara", "Dan"];
const rollCall = zh.players.rollCall;
const stageText = zh.matchStage.emptyStage;

test.use({ storageState: storageStatePath });
test.skip(() => !existsSync(storageStatePath), AUTH_SKIP_REASON);

test.beforeEach(() => {
	clearTestAccountUserData();
});

interface CloudRound {
	createdAt: string;
	matches: { id: string; teams: { playerIds: string[] }[] }[];
	restingPlayerIds: string[];
}

async function fetchCloud<T>(page: Page, url: string): Promise<T> {
	const response = await page.request.get(url, { headers: await expectedUserHeaders(page.request) });
	expect(response.ok(), `讀取 ${url} 失敗：${response.status()}`).toBe(true);
	return (await response.json()) as T;
}

async function rollCallInStage(page: Page, names: string[]): Promise<void> {
	await page.getByTestId("empty-stage").getByRole("button", { name: rollCall.trigger }).click();
	const dialog = page.getByRole("dialog");
	await dialog.getByLabel(rollCall.textLabel).fill(names.map((name, index) => `${index + 1}. ${name}`).join("\n"));
	await dialog.getByRole("button", { name: rollCall.preview }).click();
	await dialog.getByRole("button", { name: rollCall.confirm }).click();
}

test.describe("對戰頁的接龍點名雲端同步", () => {
	test("登入時在對戰頁點名並立刻建立第一輪，重新整理後名單與回合一致", async ({ page }) => {
		await page.goto(MATCHMAKER_PAGE);
		await expect(page.locator(SYNCED)).toBeVisible();
		let playerPuts = 0;
		let roundPuts = 0;
		page.on("response", (response: Response) => {
			if (response.request().method() !== "PUT" || !response.ok()) return;
			const { pathname } = new URL(response.url());
			if (pathname.startsWith(`${PLAYERS_API}/`)) playerPuts += 1;
			if (pathname === ROUND_API) roundPuts += 1;
		});

		// 不等名單同步完成就建立回合
		await rollCallInStage(page, NAMES);
		await page.getByRole("button", { name: stageText.createFirstRound }).click();

		await expect.poll(() => [playerPuts, roundPuts]).toEqual([NAMES.length, 1]);
		await expect(page.locator(SYNCED)).toBeVisible();
		const roster = await fetchCloud<{ items: { data: { id: string; name: string } }[] }>(page, PLAYERS_API);
		const { data: round } = await fetchCloud<{ data: CloudRound }>(page, ROUND_API);
		expect(roster.items.map((item) => item.data.name).sort()).toEqual(NAMES);
		const roundPlayerIds = [
			...round.matches.flatMap((match) => match.teams.flatMap((team) => team.playerIds)),
			...round.restingPlayerIds,
		];
		expect(roundPlayerIds.sort()).toEqual(roster.items.map((item) => item.data.id).sort());

		await page.reload();

		await expect(page.locator(SYNCED)).toBeVisible();
		await expect(page.getByTestId("match-stage-courts").locator("> *")).toHaveCount(1);
		expect((await fetchCloud<{ data: CloudRound }>(page, ROUND_API)).data).toEqual(round);
	});

	test("雲端名單為空且本機有資料時對戰頁顯示匯入提示，點名後消失", async ({ page }) => {
		// 測驗頁不讀寫名單，在這裡放訪客時期的本機資料不會被頁面改寫
		await page.goto("/quiz");
		await page.evaluate(
			({ key, value }) => window.localStorage.setItem(key, value),
			{
				key: ROSTER_STORAGE_KEY,
				value: JSON.stringify({
					version: 1,
					players: [
						{
							id: "guest-1",
							name: "Guest",
							gender: "other",
							colorFrom: "#4f46e5",
							colorTo: "#818cf8",
							rating: 5,
							restCount: 0,
							gamesPlayed: 0,
							isActive: true,
							createdAt: "2026-01-01T00:00:00.000Z",
						},
					],
				}),
			},
		);
		await page.goto(MATCHMAKER_PAGE);
		await expect(page.locator(SYNCED)).toBeVisible();
		const notice = page.getByTestId("local-import-notice");
		await expect(notice).toBeVisible();
		await expect(notice.getByRole("link")).toHaveAttribute("href", "/matchmaker/data#local-import");
		const readLocalRoster = () =>
			page.evaluate((key) => window.localStorage.getItem(key), ROSTER_STORAGE_KEY);
		const localRoster = await readLocalRoster();
		expect(localRoster).toContain("Guest");

		await rollCallInStage(page, ["Amy", "Ben"]);

		await expect(notice).toHaveCount(0);
		await expect(page.locator(SYNCED)).toBeVisible();
		expect(await readLocalRoster()).toBe(localRoster);
	});
});
