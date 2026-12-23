import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import { ROSTER_STORAGE_KEY, ROUND_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import zh from "@/messages/zh-TW.json";
import { isBrowserNoise } from "../helpers/browser-noise";

// 訪客在對戰頁的空白狀態貼上接龍，不換頁就能建立第一輪。
// 名單由操作產生，不以 addInitScript 種資料：init script 每次導覽都會重跑，重新整理後會蓋掉名單。

// Turbopack 的 HMR client 與 global-error 是延遲載入的 chunk，被下一次導覽中斷時只在 WebKit 出現
const KNOWN_DEV_ONLY_NOISE = /ChunkLoadError.*(hmr-client|global-error)/;
const MIN_TOUCH_HEIGHT = 44;
const NAMES = ["Amy", "Ben", "Cara", "Dan"];
const rollCall = zh.players.rollCall;
const stageText = zh.matchStage.emptyStage;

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

async function expectTouchHeight(control: Locator): Promise<void> {
	const box = await control.boundingBox();
	expect(box?.height ?? 0, `${await control.innerText()} 的觸控高度`).toBeGreaterThanOrEqual(MIN_TOUCH_HEIGHT);
}

async function readStored(page: Page, key: string): Promise<Record<string, unknown>> {
	return page.evaluate((storageKey) => JSON.parse(window.localStorage.getItem(storageKey) ?? "{}"), key);
}

test("訪客在對戰頁貼上接龍後不換頁就能建立第一輪", async ({ page }) => {
	const consoleIssues = trackConsoleIssues(page);
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/matchmaker");
	const emptyStage = page.getByTestId("empty-stage");
	const trigger = emptyStage.getByRole("button", { name: rollCall.trigger });
	await expect(trigger).toBeVisible();
	await expectTouchHeight(trigger);
	await expectTouchHeight(emptyStage.getByRole("link", { name: stageText.addPlayers }));
	const isOverflowing = await page.evaluate(
		() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
	);
	expect(isOverflowing, "頁面不應有水平捲動").toBe(false);

	await trigger.click();
	const dialog = page.getByRole("dialog");
	await dialog.getByLabel(rollCall.textLabel).fill(NAMES.map((name, index) => `${index + 1}. ${name}`).join("\n"));
	await dialog.getByRole("button", { name: rollCall.preview }).click();
	await dialog.getByRole("button", { name: rollCall.confirm }).click();

	await expect(dialog).toHaveCount(0);
	const createButton = emptyStage.getByRole("button", { name: stageText.createFirstRound });
	await expect(createButton).toBeFocused();
	await expectTouchHeight(createButton);
	await page.keyboard.press("Enter");

	await expect(emptyStage).toHaveCount(0);
	const courts = page.getByTestId("match-stage-courts").locator("> *");
	await expect(courts).toHaveCount(1);
	const readNames = async () => {
		const { players } = (await readStored(page, ROSTER_STORAGE_KEY)) as { players?: { name: string }[] };
		return players?.map((player) => player.name);
	};
	await expect.poll(readNames).toEqual(NAMES);
	const readRound = async () => (await readStored(page, ROUND_STORAGE_KEY)).round;
	await expect.poll(readRound).toBeTruthy();
	const savedRound = await readRound();

	await page.reload();

	await expect(courts).toHaveCount(1);
	expect(await readNames()).toEqual(NAMES);
	expect(await readRound()).toEqual(savedRound);
	await expect(page).toHaveURL(/\/matchmaker$/);
	expect(consoleIssues).toEqual([]);
});
