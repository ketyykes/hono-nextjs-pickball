import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import zh from "@/messages/zh-TW.json";

// 手機橫放與直向小螢幕上，參賽者頁的對話框每個操作都要點得到。
// 版面、疊放與捲動位置只能在真實瀏覽器判定；class 契約由 components/ui/dialog.layout.test.tsx 守住。

const ROSTER_STORAGE_KEY = "matchmaker:roster:v1";
const PLAYERS_PAGE = "/matchmaker/players";
const NAVBAR_HEIGHT = 56;

const text = zh.players;

// 對話框的送出鈕與頁首按鈕同名，所以頁首按鈕限定在 main 內
function headerAddButton(page: Page): Locator {
	return page.getByRole("main").getByRole("button", { name: text.page.add, exact: true });
}

async function openEmptyRoster(page: Page): Promise<void> {
	// 先到同源頁面才能操作 localStorage；只移除名單，不清其他資料
	await page.goto("/");
	await page.evaluate((key) => window.localStorage.removeItem(key), ROSTER_STORAGE_KEY);
	await page.goto(PLAYERS_PAGE);
	await expect(page.getByText(text.empty.title)).toBeVisible();
}

/** 由頁首開啟新增對話框，並等開啟動畫結束：動畫會縮放對話框，途中量到的座標不準 */
async function openAddDialog(page: Page): Promise<Locator> {
	await headerAddButton(page).click();
	const dialog = page.getByRole("dialog", { name: text.dialog.addTitle });
	await expect(dialog).toBeVisible();
	await expect
		.poll(() =>
			dialog.evaluate((element) =>
				element.getAnimations().some((animation) => animation.playState === "running"),
			),
		)
		.toBe(false);
	return dialog;
}

async function boxOf(locator: Locator) {
	const box = await locator.boundingBox();
	if (box === null) throw new Error("元素應可見");
	return box;
}

/** 該座標實際點到的元素是否在 selector 之內 */
function hits(page: Page, x: number, y: number, selector: string): Promise<boolean> {
	return page.evaluate(
		(target) => {
			const element = document.elementFromPoint(target.x, target.y);
			return element !== null && element.closest(target.selector) !== null;
		},
		{ x, y, selector },
	);
}

test.describe("矮視窗與小螢幕的參賽者對話框", () => {
	test("手機橫放時可捲動新增參賽者對話框並送出", async ({ page }) => {
		const playerName = "Landscape Player";

		for (const viewport of [
			{ width: 667, height: 375 },
			{ width: 844, height: 390 },
		]) {
			const tag = `${viewport.width}x${viewport.height}`;
			await page.setViewportSize(viewport);
			await openEmptyRoster(page);

			const dialog = await openAddDialog(page);
			const box = await boxOf(dialog);
			expect(box.y, `${tag} 對話框上緣`).toBeGreaterThanOrEqual(0);
			expect(box.y + box.height, `${tag} 對話框下緣`).toBeLessThanOrEqual(viewport.height);

			// 送出鈕在框內最下方：空白送出後要捲回最上方的錯誤訊息
			await dialog.getByRole("button", { name: text.form.submitAdd, exact: true }).click();
			await expect(dialog.getByRole("alert")).toBeInViewport({ ratio: 1 });

			await dialog.getByLabel(text.form.name).fill(playerName);
			const gender = dialog.getByRole("combobox", { name: text.form.gender });
			await gender.click();
			await page.getByRole("option", { name: zh.matchmakerLabels.gender.female, exact: true }).click();
			await expect(gender).toHaveText(zh.matchmakerLabels.gender.female);
			await dialog.getByRole("button", { name: `${text.form.presetBeginner} 1.00` }).click();
			await dialog.getByRole("button", { name: text.form.submitAdd, exact: true }).click();

			await expect(dialog).toBeHidden();
			await expect(page.getByText(playerName, { exact: true })).toBeVisible();
			await expect(headerAddButton(page)).toBeFocused();
		}
	});

	test("直向小螢幕的對話框疊在導覽列之上且關閉鈕容易點中", async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 553 });
		await openEmptyRoster(page);
		const dialog = await openAddDialog(page);

		const title = await boxOf(dialog.locator('[data-slot="dialog-title"]'));
		// 標題要真的落在導覽列的範圍內，下面的命中檢查才有意義
		expect(title.y, "標題上緣應在導覽列範圍內").toBeLessThan(NAVBAR_HEIGHT);
		expect(
			await hits(page, title.x + title.width / 2, title.y + title.height / 2, '[data-slot="dialog-title"]'),
			"標題中心應命中標題",
		).toBe(true);
		expect(await hits(page, 8, NAVBAR_HEIGHT / 2, '[data-slot="dialog-overlay"]'), "導覽列應被遮罩蓋住").toBe(
			true,
		);

		// 圖示只有 16px；點在圖示外、44px 點擊範圍內的位置
		const close = await boxOf(dialog.locator('[data-slot="dialog-close"]'));
		await page.mouse.click(close.x + close.width / 2 - 16, close.y + close.height / 2 + 16);

		await expect(dialog).toBeHidden();
		await expect(headerAddButton(page)).toBeFocused();
	});

	test("刪除名單最後一位後焦點在名單標題且頁面不跳到頂端", async ({ page }) => {
		const players = Array.from({ length: 12 }, (_, index) => ({
			id: `e2e-small-viewport-${index + 1}`,
			name: `Guest Player ${index + 1}`,
			gender: "other",
			colorFrom: "#4f46e5",
			colorTo: "#818cf8",
			rating: 5,
			restCount: 0,
			gamesPlayed: 0,
			isActive: true,
			createdAt: "2026-01-01T00:00:00.000Z",
		}));
		await page.addInitScript(
			({ key, value }) => {
				window.localStorage.setItem(key, value);
			},
			{ key: ROSTER_STORAGE_KEY, value: JSON.stringify({ version: 1, players }) },
		);
		await page.setViewportSize({ width: 375, height: 667 });
		await page.goto(PLAYERS_PAGE);

		const deleteButtons = page.getByRole("button", { name: text.card.delete, exact: true });
		await expect(deleteButtons).toHaveCount(players.length);
		await deleteButtons.last().click();
		const alert = page.getByRole("alertdialog", { name: text.list.deleteTitle });
		await alert.getByRole("button", { name: text.list.confirmDelete, exact: true }).click();

		await expect(alert).toBeHidden();
		await expect(deleteButtons).toHaveCount(players.length - 1);
		await expect(page.getByRole("heading", { level: 1, name: text.page.title })).toBeFocused();
		expect(await page.evaluate(() => window.scrollY), "頁面不應跳回頂端").toBeGreaterThan(0);
	});
});
