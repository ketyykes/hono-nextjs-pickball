import { existsSync } from "node:fs";
import { test, expect, type Page, type Response } from "@playwright/test";
import { AUTH_SKIP_REASON, storageStatePath } from "../helpers/storage-state";
import { clearTestAccountUserData, expectedUserHeaders } from "../helpers/user-data";
import zhTW from "@/messages/zh-TW.json";

// 登入後開新球聚由後端單一批次清除回合與分槽並把名單的休息次數歸零。
// 所有等待都以 data-sync-status、response 或 expect.poll 為依據，不用固定延遲。

const MATCHMAKER_PAGE = "/matchmaker";
const PLAYERS_API = "/api/matchmaker/players";
const ROUND_API = "/api/matchmaker/round";
const NEW_SESSION_API = "/api/matchmaker/new-session";
const SYNCED = '[data-sync-status="synced"]';
const COURT_GRIDS = '[data-testid="match-stage-courts"] [data-testid$="-grid"]';

test.use({ storageState: storageStatePath });
test.skip(() => !existsSync(storageStatePath), AUTH_SKIP_REASON);

test.beforeEach(() => {
	clearTestAccountUserData();
});

function buildPlayer(index: number) {
	return {
		id: `ns${index}`,
		name: `Player${index}`,
		gender: "other" as const,
		colorFrom: "#4f46e5",
		colorTo: "#818cf8",
		rating: 3,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-01-01T00:00:00.000Z",
	};
}

// 準備雲端名單走 API 而非 UI：比逐一開 Dialog 快且穩。
// page.request 與頁面共用同一份 storage state 的 cookie，等同已登入的同一位使用者。
async function seedCloudPlayers(page: Page, count: number) {
	for (let index = 1; index <= count; index++) {
		const player = buildPlayer(index);
		const response = await page.request.put(`${PLAYERS_API}/${player.id}`, {
			data: { data: player, version: 0 },
			headers: await expectedUserHeaders(page.request),
		});
		expect(response.ok(), `seeding cloud player ${player.id} failed: ${response.status()}`).toBe(true);
	}
}

function isRoundPut(response: Response) {
	return response.url().endsWith(ROUND_API) && response.request().method() === "PUT";
}

function isNewSessionPost(response: Response) {
	return response.url().endsWith(NEW_SESSION_API) && response.request().method() === "POST";
}

async function readCloudRestCountSum(page: Page): Promise<number> {
	const response = await page.request.get(PLAYERS_API, {
		headers: await expectedUserHeaders(page.request),
	});
	const body = (await response.json()) as { items: { data: { restCount: number } }[] };
	return body.items.reduce((sum, item) => sum + item.data.restCount, 0);
}

async function readCloudRoundData(page: Page): Promise<unknown> {
	const response = await page.request.get(ROUND_API, {
		headers: await expectedUserHeaders(page.request),
	});
	return ((await response.json()) as { data: unknown }).data;
}

test.describe("matchmaker 開新球聚雲端同步", () => {
	test("雲端模式開新球聚後雲端回合清除且名單休息次數歸零", async ({ page }) => {
		// 5 位參賽者、預設 1 場地單打：每輪 3 位休息。休息次數在產生下一輪時結算，所以產生兩輪
		await seedCloudPlayers(page, 5);
		await page.goto(MATCHMAKER_PAGE);
		await expect(page.locator(SYNCED)).toBeVisible();

		const generate = page.getByRole("button", { name: zhTW.matchStage.controls.generate });
		await Promise.all([
			page.waitForResponse((response) => isRoundPut(response) && response.ok()),
			generate.click(),
		]);
		await expect(page.locator(COURT_GRIDS)).toHaveCount(1);
		await expect(page.locator(SYNCED)).toBeVisible();
		await Promise.all([
			page.waitForResponse((response) => isRoundPut(response) && response.ok()),
			generate.click(),
		]);
		await expect(page.locator(SYNCED)).toBeVisible();
		await expect.poll(() => readCloudRestCountSum(page)).toBeGreaterThan(0);
		expect(await readCloudRoundData(page)).not.toBeNull();

		await page
			.getByRole("button", { name: zhTW.matchStage.newSession.trigger, exact: true })
			.click();
		const dialog = page.getByRole("alertdialog");
		await expect(dialog).toBeVisible();
		const [newSessionResponse] = await Promise.all([
			page.waitForResponse(isNewSessionPost),
			dialog
				.getByRole("button", { name: zhTW.matchStage.newSession.confirm, exact: true })
				.click(),
		]);
		expect(newSessionResponse.status()).toBe(200);

		await expect.poll(() => readCloudRestCountSum(page)).toBe(0);
		await expect.poll(() => readCloudRoundData(page)).toBeNull();
		await expect(
			page.getByTestId("match-stage-region").getByText(zhTW.matchStage.emptyStage.readyTitle),
		).toBeVisible();
		await expect(page.locator(SYNCED)).toBeVisible();
	});
});
