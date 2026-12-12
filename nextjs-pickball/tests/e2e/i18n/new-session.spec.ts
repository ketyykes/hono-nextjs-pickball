import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import { ROSTER_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";

// 英文對戰頁的開新球聚入口與確認框。種資料沿用 matchmaker-play.spec.ts 的做法：
// 以 addInitScript 寫入 localStorage，球員姓名一律用英文，以免干擾「不含中日韓字元」斷言。
// 期望值一律取自 en.json；不使用固定延遲，一律等待可見性斷言。

const CREATED_AT = "2026-01-01T00:00:00.000Z";
const ENGLISH_NAMES = ["Amy", "Ben", "Cara", "Dan"] as const;
const KNOWN_DEV_ONLY_NOISE = /ChunkLoadError.*(hmr-client|global-error)/;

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

// 4 位參賽者，其中一位 restCount 為 1，讓開新球聚的觸發鈕不是停用狀態
function buildPlayers() {
	return ENGLISH_NAMES.map((name, index) => ({
		id: `e2e-ns-en-player-${index + 1}`,
		name,
		gender: "other" as const,
		colorFrom: "#4f46e5",
		colorTo: "#818cf8",
		rating: 5,
		restCount: index === 0 ? 1 : 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: CREATED_AT,
	}));
}

test.describe("英文介面的開新球聚", () => {
	test("英文對戰頁的開新球聚按鈕與確認框顯示英文", async ({ page }) => {
		const consoleIssues = trackConsoleIssues(page);
		const copy = en.matchStage.newSession;
		for (const text of Object.values(copy)) {
			expect(text).not.toMatch(CJK_PATTERN);
		}

		await page.addInitScript(
			({ key, value }) => {
				window.localStorage.setItem(key, value);
			},
			{ key: ROSTER_STORAGE_KEY, value: JSON.stringify({ version: 1, players: buildPlayers() }) },
		);
		await page.goto("/en/matchmaker");

		const trigger = page.getByRole("button", { name: copy.trigger, exact: true });
		await expect(trigger).toBeEnabled();
		const rosterBefore = await page.evaluate(
			(key) => window.localStorage.getItem(key),
			ROSTER_STORAGE_KEY,
		);
		expect(rosterBefore).not.toBeNull();

		await trigger.click();
		const dialog = page.getByRole("alertdialog");
		await expect(dialog).toBeVisible();
		await expect(dialog.getByText(copy.title, { exact: true })).toBeVisible();
		await expect(dialog.getByText(copy.description, { exact: true })).toBeVisible();
		await expect(dialog.getByRole("button", { name: copy.cancel, exact: true })).toBeVisible();
		await expect(dialog.getByRole("button", { name: copy.confirm, exact: true })).toBeVisible();
		expect(await dialog.innerText()).not.toMatch(CJK_PATTERN);

		await dialog.getByRole("button", { name: copy.cancel, exact: true }).click();
		await expect(dialog).toHaveCount(0);
		expect(
			await page.evaluate((key) => window.localStorage.getItem(key), ROSTER_STORAGE_KEY),
		).toBe(rosterBefore);

		expect(
			consoleIssues,
			`unexpected console issues:\n${consoleIssues.join("\n")}`,
		).toEqual([]);
	});
});
