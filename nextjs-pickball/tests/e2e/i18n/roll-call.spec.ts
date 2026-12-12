import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { createTranslator } from "next-intl";

import { ROSTER_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";

// 英文參賽者頁的接龍點名。種資料沿用 new-session.spec.ts（i18n）的做法：以 addInitScript 寫入
// localStorage，名單與接龍中的名字一律用英文，以免干擾「不含中日韓字元」斷言。
// 期望值一律取自 en.json；帶參數者以 createTranslator 渲染。不使用固定延遲，一律等待可見性斷言。

const CREATED_AT = "2026-01-01T00:00:00.000Z";
const KNOWN_DEV_ONLY_NOISE = /ChunkLoadError.*(hmr-client|global-error)/;

// 缺 key 或 ICU 參數時 createTranslator 預設回傳 key 路徑，斷言會空洞通過，所以遇錯一律拋出
const tPlayers = createTranslator({
	locale: "en",
	messages: en,
	namespace: "players",
	onError: (error) => {
		throw error;
	},
});
const rollCall = en.players.rollCall;

// 標題行沒有編號，會列在「未採用的行」；Ben +1 帶一位未具名的同行者；Eli 是名單上沒有的新名字
const HEADING_LINE = "Saturday game";
const ROLL_CALL_TEXT = `${HEADING_LINE}\n1. Amy\n2. Ben +1\n3. Eli`;

function trackConsoleIssues(page: Page): string[] {
	const issues: string[] = [];
	page.on("console", (msg) => {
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

// Amy 出場中、Ben 暫停（接龍上有，恢復出場）、Cara 與 Dan 出場中但不在接龍上（未到）
function buildPlayers() {
	return [
		{ name: "Amy", isActive: true },
		{ name: "Ben", isActive: false },
		{ name: "Cara", isActive: true },
		{ name: "Dan", isActive: true },
	].map(({ name, isActive }, index) => ({
		id: `e2e-rc-en-player-${index + 1}`,
		name,
		gender: "other" as const,
		colorFrom: "#4f46e5",
		colorTo: "#818cf8",
		rating: 5,
		restCount: 0,
		gamesPlayed: 0,
		isActive,
		createdAt: CREATED_AT,
	}));
}

function playerCard(page: Page, name: string) {
	return page.locator('[data-slot="card"]').filter({ has: page.getByText(name, { exact: true }) });
}

test.describe("英文介面的接龍點名", () => {
	test("英文語系的接龍點名對話框、預覽與結果為英文", async ({ page }) => {
		const consoleIssues = trackConsoleIssues(page);
		// 文案本身先確認沒有中日韓字元，避免斷言對著含漢字的值空洞通過
		for (const text of Object.values(rollCall)) {
			expect(text).not.toMatch(CJK_PATTERN);
		}

		await page.addInitScript(
			({ key, value }) => {
				window.localStorage.setItem(key, value);
			},
			{ key: ROSTER_STORAGE_KEY, value: JSON.stringify({ version: 1, players: buildPlayers() }) },
		);
		await page.goto("/en/matchmaker/players");
		await expect(page.getByText(tPlayers("page.count", { count: 4 }), { exact: true })).toBeVisible();

		// 入口與輸入畫面
		const trigger = page.getByRole("button", { name: rollCall.trigger, exact: true });
		await expect(trigger).toBeVisible();
		await trigger.click();
		const dialog = page.getByRole("dialog", { name: rollCall.title, exact: true });
		await expect(dialog).toBeVisible();
		await expect(dialog.getByText(rollCall.description, { exact: true })).toBeVisible();
		const textbox = dialog.getByRole("textbox", { name: rollCall.textLabel, exact: true });
		await expect(textbox).toHaveAttribute("placeholder", rollCall.textPlaceholder);
		expect(await dialog.innerText()).not.toMatch(CJK_PATTERN);

		// 預覽各區
		await textbox.fill(ROLL_CALL_TEXT);
		await dialog.getByRole("button", { name: rollCall.preview, exact: true }).click();
		await expect(dialog.getByRole("heading", { name: tPlayers("rollCall.presentHeading", { count: 2 }) })).toBeVisible();
		await expect(dialog.getByText(tPlayers("rollCall.nameWithCompanions", { name: "Ben", count: 1 }), { exact: true })).toBeVisible();
		await expect(dialog.getByText(rollCall.restoreTag, { exact: true })).toBeVisible();
		await expect(dialog.getByRole("heading", { name: tPlayers("rollCall.absentHeading", { count: 2 }) })).toBeVisible();
		await expect(dialog.getByRole("checkbox", { name: rollCall.pauseAbsent, exact: true })).toBeChecked();
		await expect(dialog.getByRole("heading", { name: tPlayers("rollCall.newHeading", { count: 1 }) })).toBeVisible();
		await expect(dialog.getByRole("checkbox", { name: "Eli", exact: true })).toBeChecked();
		await expect(dialog.getByText(tPlayers("rollCall.newDefaults", { gender: "other", rating: "3.00" }), { exact: true })).toBeVisible();
		await expect(dialog.getByText(tPlayers("rollCall.companions", { count: 1 }), { exact: true })).toBeVisible();
		await dialog.getByText(tPlayers("rollCall.ignoredHeading", { count: 1 }), { exact: true }).click();
		await expect(
			dialog.getByText(
				tPlayers("rollCall.ignoredLine", {
					line: 1,
					text: HEADING_LINE,
					reason: rollCall.reasonUnnumbered,
				}),
				{ exact: true },
			),
		).toBeVisible();
		await expect(dialog.getByRole("button", { name: rollCall.back, exact: true })).toBeVisible();
		await expect(dialog.getByRole("button", { name: rollCall.cancel, exact: true })).toBeVisible();
		expect(await dialog.innerText()).not.toMatch(CJK_PATTERN);

		// 確認後的結果
		await dialog.getByRole("button", { name: rollCall.confirm, exact: true }).click();
		await expect(dialog).toBeHidden();
		await expect(playerCard(page, "Eli")).toBeVisible();
		await expect(page.getByText(tPlayers("page.count", { count: 5 }), { exact: true })).toBeVisible();
		await expect(playerCard(page, "Ben").getByText(en.players.card.sittingOut, { exact: true })).toHaveCount(0);
		await expect(playerCard(page, "Cara").getByText(en.players.card.sittingOut, { exact: true })).toBeVisible();
		await expect(playerCard(page, "Dan").getByText(en.players.card.sittingOut, { exact: true })).toBeVisible();

		expect(consoleIssues, `不應有 console error/warning：\n${consoleIssues.join("\n")}`).toEqual([]);
	});
});
