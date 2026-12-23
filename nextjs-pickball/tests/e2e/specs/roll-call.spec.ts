import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { createTranslator } from "next-intl";

import { ROSTER_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import zh from "@/messages/zh-TW.json";
import { isBrowserNoise } from "../helpers/browser-noise";

// 參賽者頁的貼上接龍點名（訪客、本機模式）。種資料沿用 new-session.spec.ts 的做法：
// 以 addInitScript 在頁面 script 執行前寫入 localStorage（init script 每次導覽都會重跑，
// 所以本檔只導覽一次）。名單與接龍中的名字一律用英文字母；文案取自 messages/zh-TW.json，
// 帶參數者以 createTranslator 渲染。等待一律以可見性斷言或 expect.poll 讀 localStorage，不使用固定延遲。

const CREATED_AT = "2026-01-01T00:00:00.000Z";
const PLAYERS_PAGE = "/matchmaker/players";

// 已知的 dev-only 噪音，不視為本測試的失敗（理由同 player-roster.spec.ts：
// Turbopack 的 HMR client 與 global-error 是延遲載入的 chunk，被下一次導覽中斷時只在 WebKit 出現）。
const KNOWN_DEV_ONLY_NOISE = /ChunkLoadError.*(hmr-client|global-error)/;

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

// 接龍：Amy、Cara 原本出場中，Dan 原本暫停，Ben 不在接龍上；Eli、Finn 是名單上沒有的新名字
const ROLL_CALL_TEXT = "1. Amy\n2. Cara\n3. Dan\n4. Eli\n5. Finn";

function trackConsoleIssues(page: Page): string[] {
	const issues: string[] = [];
	page.on("console", (msg) => {
		if (isBrowserNoise(msg.text())) return;
		if (msg.type() === "error" || msg.type() === "warning") {
			issues.push(`[console.${msg.type()}] ${msg.text()}`);
		}
	});
	page.on("pageerror", (error) => {
		if (KNOWN_DEV_ONLY_NOISE.test(error.message)) return;
		issues.push(`[pageerror] ${error.message}`);
	});
	return issues;
}

interface SeedPlayer {
	id: string;
	name: string;
	gender: "male" | "female" | "other";
	colorFrom: string;
	colorTo: string;
	rating: number;
	restCount: number;
	gamesPlayed: number;
	isActive: boolean;
	createdAt: string;
}

function buildPlayer(
	index: number,
	name: string,
	overrides: Partial<Pick<SeedPlayer, "restCount" | "isActive">> = {},
): SeedPlayer {
	return {
		id: `e2e-rc-player-${index}`,
		name,
		gender: "other",
		colorFrom: "#4f46e5",
		colorTo: "#818cf8",
		rating: 5,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: CREATED_AT,
		...overrides,
	};
}

// 休息次數各不相同，才分得出「恢復出場以持續出場者的最小值為基準」與保留本人的值
function buildRoster(): SeedPlayer[] {
	return [
		buildPlayer(1, "Amy", { restCount: 4 }),
		buildPlayer(2, "Ben", { restCount: 6 }),
		buildPlayer(3, "Cara", { restCount: 2 }),
		buildPlayer(4, "Dan", { isActive: false, restCount: 1 }),
	];
}

async function seedRoster(page: Page, players: readonly SeedPlayer[]): Promise<void> {
	await page.addInitScript(
		({ key, value }) => {
			window.localStorage.setItem(key, value);
		},
		{ key: ROSTER_STORAGE_KEY, value: JSON.stringify({ version: 1, players }) },
	);
}

async function readRosterRaw(page: Page): Promise<string | null> {
	return page.evaluate((key) => window.localStorage.getItem(key), ROSTER_STORAGE_KEY);
}

async function readRosterPlayers(page: Page): Promise<SeedPlayer[]> {
	const raw = await readRosterRaw(page);
	if (raw === null) return [];
	return (JSON.parse(raw) as { players: SeedPlayer[] }).players;
}

function playerCard(page: Page, name: string): Locator {
	return page.locator('[data-slot="card"]').filter({ has: page.getByText(name, { exact: true }) });
}

// 貼上接龍並按「預覽」，回傳對話框供後續斷言
async function openAndPreview(page: Page, text: string): Promise<Locator> {
	await page.getByRole("button", { name: rollCall.trigger, exact: true }).click();
	const dialog = page.getByRole("dialog", { name: rollCall.title, exact: true });
	await expect(dialog).toBeVisible();
	const textbox = dialog.getByRole("textbox", { name: rollCall.textLabel, exact: true });
	// 對話框關閉時文字會清空，重開後應是空的
	await expect(textbox).toHaveValue("");
	await textbox.fill(text);
	await dialog.getByRole("button", { name: rollCall.preview, exact: true }).click();
	await expect(dialog.getByRole("heading", { name: tPlayers("rollCall.presentHeading", { count: 3 }) })).toBeVisible();
	return dialog;
}

test.describe("貼上接龍點名", () => {
	test("貼上接龍點名：預覽後確認才更新名單，取消則不變", async ({ page }) => {
		const consoleIssues = trackConsoleIssues(page);
		await seedRoster(page, buildRoster());
		await page.goto(PLAYERS_PAGE);

		await expect(page.getByText(tPlayers("page.count", { count: 4 }), { exact: true })).toBeVisible();
		await expect(page.getByRole("button", { name: rollCall.trigger, exact: true })).toBeVisible();
		const rosterBefore = await readRosterRaw(page);
		expect(rosterBefore).not.toBeNull();

		// 第一次：預覽後取消，名單與儲存內容逐字不變
		let dialog = await openAndPreview(page, ROLL_CALL_TEXT);
		await expect(dialog.getByRole("heading", { name: tPlayers("rollCall.absentHeading", { count: 1 }) })).toBeVisible();
		await expect(dialog.getByRole("heading", { name: tPlayers("rollCall.newHeading", { count: 2 }) })).toBeVisible();
		await expect(dialog.getByText(tPlayers("rollCall.newDefaults", { gender: "other", rating: "3.00" }), { exact: true })).toBeVisible();
		await dialog.getByRole("button", { name: rollCall.cancel, exact: true }).click();
		await expect(dialog).toBeHidden();

		await expect(page.getByText(tPlayers("page.count", { count: 4 }), { exact: true })).toBeVisible();
		await expect(playerCard(page, "Eli")).toHaveCount(0);
		expect(await readRosterRaw(page)).toBe(rosterBefore);

		// 第二次：取消勾選 Finn 後確認，只新增 Eli
		dialog = await openAndPreview(page, ROLL_CALL_TEXT);
		const finn = dialog.getByRole("checkbox", { name: "Finn", exact: true });
		const eli = dialog.getByRole("checkbox", { name: "Eli", exact: true });
		await expect(eli).toBeChecked();
		await expect(finn).toBeChecked();
		await finn.uncheck();
		await expect(finn).not.toBeChecked();
		await expect(dialog.getByRole("checkbox", { name: rollCall.pauseAbsent, exact: true })).toBeChecked();
		await dialog.getByRole("button", { name: rollCall.confirm, exact: true }).click();
		await expect(dialog).toBeHidden();

		// 畫面：Eli 新增、Finn 沒有；Ben 未列在接龍上而暫停；Dan 恢復出場
		await expect(playerCard(page, "Eli")).toBeVisible();
		await expect(page.getByText(tPlayers("page.count", { count: 5 }), { exact: true })).toBeVisible();
		await expect(playerCard(page, "Finn")).toHaveCount(0);
		await expect(playerCard(page, "Ben").getByText(zh.players.card.sittingOut, { exact: true })).toBeVisible();
		await expect(playerCard(page, "Dan").getByText(zh.players.card.sittingOut, { exact: true })).toHaveCount(0);
		await expect(playerCard(page, "Amy").getByText(zh.players.card.sittingOut, { exact: true })).toHaveCount(0);
		await expect(playerCard(page, "Cara").getByText(zh.players.card.sittingOut, { exact: true })).toHaveCount(0);

		// 儲存內容與預覽一致：Dan 的休息次數取持續出場的 Amy、Cara 的最小值 2；Eli 取確認後出場中者的最小值 2
		await expect
			.poll(async () => (await readRosterPlayers(page)).map((player) => player.name))
			.toEqual(["Amy", "Ben", "Cara", "Dan", "Eli"]);
		const stored = new Map((await readRosterPlayers(page)).map((player) => [player.name, player]));
		expect(stored.get("Ben")).toMatchObject({ isActive: false, restCount: 6 });
		expect(stored.get("Dan")).toMatchObject({ isActive: true, restCount: 2 });
		expect(stored.get("Amy")).toMatchObject({ isActive: true, restCount: 4 });
		expect(stored.get("Cara")).toMatchObject({ isActive: true, restCount: 2 });
		expect(stored.get("Eli")).toMatchObject({ isActive: true, gender: "other", rating: 3, restCount: 2 });
		expect(stored.has("Finn")).toBe(false);

		expect(consoleIssues, `不應有 console error/warning：\n${consoleIssues.join("\n")}`).toEqual([]);
	});
});
