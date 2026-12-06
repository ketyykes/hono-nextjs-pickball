import { existsSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";

import { LOCALE_NATIVE_NAMES } from "@/i18n/locale-names";
import { AUTH_SKIP_REASON, storageStatePath } from "../helpers/storage-state";
import { clearTestAccountUserData, expectedUserHeaders } from "../helpers/user-data";

// 登入後切換語系，雲端名單仍在。兩語系同 origin、同一支 API，整頁載入會重跑同步流程，
// 所以要在登入態下再驗一次。等待一律以 data-sync-status 或可見性為依據，不用固定延遲。

const PLAYERS_PAGE = "/matchmaker/players";
const EN_PLAYERS_PAGE = "/en/matchmaker/players";
const PLAYERS_API = "/api/matchmaker/players";
const SYNCED = '[data-sync-status="synced"]';
const ENGLISH_NAMES = ["Cloud Amy", "Cloud Ben"] as const;

test.use({ storageState: storageStatePath });
test.skip(() => !existsSync(storageStatePath), AUTH_SKIP_REASON);

test.beforeEach(() => {
	clearTestAccountUserData();
});

function buildPlayer(id: string, name: string) {
	return {
		id,
		name,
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

// 準備雲端資料走 API 而非 UI；page.request 與頁面共用同一份 storage state 的 cookie
async function seedCloudPlayers(page: Page): Promise<void> {
	for (const [index, name] of ENGLISH_NAMES.entries()) {
		const player = buildPlayer(`locale-switch-p${index + 1}`, name);
		const response = await page.request.put(`${PLAYERS_API}/${player.id}`, {
			data: { data: player, version: 0 },
			headers: await expectedUserHeaders(page.request),
		});
		expect(response.ok(), `種入雲端參賽者 ${player.id} 失敗：${response.status()}`).toBe(true);
	}
}

async function readCloudPlayers(page: Page): Promise<unknown> {
	const response = await page.request.get(PLAYERS_API, {
		headers: await expectedUserHeaders(page.request),
	});
	expect(response.ok(), `GET ${PLAYERS_API} 失敗：${response.status()}`).toBe(true);
	return response.json();
}

async function expectCloudRosterListed(page: Page, label: string): Promise<void> {
	await expect(page.locator(SYNCED), `${label} 同步狀態為 synced`).toBeVisible();
	for (const name of ENGLISH_NAMES) {
		await expect(
			page.getByRole("main").getByText(name, { exact: true }).first(),
			`${label} 列出 ${name}`,
		).toBeVisible();
	}
}

test.describe("登入後切換語系", () => {
	test("登入後切換語系雲端資料仍在", async ({ page }) => {
		await seedCloudPlayers(page);
		const cloudBefore = await readCloudPlayers(page);

		await page.goto(PLAYERS_PAGE);
		await expectCloudRosterListed(page, "中文頁");

		await page.getByRole("banner").getByRole("link", { name: LOCALE_NATIVE_NAMES.en }).click();
		await expect(page).toHaveURL((url) => url.pathname === EN_PLAYERS_PAGE);
		await expect(page.locator("html")).toHaveAttribute("lang", "en");
		await expectCloudRosterListed(page, "英文頁");

		expect(await readCloudPlayers(page), "切換語系前後雲端名單 API 的內容應相同").toEqual(cloudBefore);
	});
});
