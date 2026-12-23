import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";

// 英文對戰頁空白狀態的接龍點名（訪客）。英文按鈕較長，以 320 寬檢查換行。

const rollCall = en.players.rollCall;
const stageText = en.matchStage.emptyStage;

async function expectNoHorizontalScroll(page: Page, label: string): Promise<void> {
	const isOverflowing = await page.evaluate(
		() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
	);
	expect(isOverflowing, `${label} 不應有水平捲動`).toBe(false);
}

test("英文對戰頁的接龍點名為英文且窄螢幕不溢出", async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await page.goto("/en/matchmaker");
	const emptyStage = page.getByTestId("empty-stage");
	const trigger = emptyStage.getByRole("button", { name: rollCall.trigger, exact: true });
	await expect(trigger).toBeVisible();
	await expect(emptyStage.getByRole("link", { name: stageText.addPlayers, exact: true })).toBeVisible();
	await expect(emptyStage.getByText(stageText.noPlayersDescription, { exact: true })).toBeVisible();
	expect(await emptyStage.innerText()).not.toMatch(CJK_PATTERN);
	await expectNoHorizontalScroll(page, "空白狀態");

	await trigger.click();
	const dialog = page.getByRole("dialog");
	await expect(dialog).toBeVisible();
	expect(await dialog.innerText()).not.toMatch(CJK_PATTERN);
	await dialog.getByLabel(rollCall.textLabel, { exact: true }).fill("1. Amy\n2. Ben");
	await dialog.getByRole("button", { name: rollCall.preview, exact: true }).click();
	await dialog.getByRole("button", { name: rollCall.confirm, exact: true }).click();

	await expect(emptyStage.getByRole("button", { name: stageText.createFirstRound, exact: true })).toBeFocused();
	expect(await emptyStage.innerText()).not.toMatch(CJK_PATTERN);
	await expectNoHorizontalScroll(page, "點名後");
});
