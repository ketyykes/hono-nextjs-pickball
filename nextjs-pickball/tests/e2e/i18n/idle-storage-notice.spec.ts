import { expect, test } from "@playwright/test";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";

// iPhone 訪客的名單可能被瀏覽器清掉的提示。瀏覽器實際刪除資料的時機無法自動驗證。

const NAVIGATION_TIMEOUT = 15_000;
const PLAYER = {
	id: "p1",
	name: "Amy",
	gender: "female",
	colorFrom: "#0E6B63",
	colorTo: "#134E4A",
	rating: 3,
	restCount: 0,
	gamesPlayed: 0,
	isActive: true,
	createdAt: "2026-12-24T00:00:00.000Z",
};

test.use({
	userAgent:
		"Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1",
	viewport: { width: 320, height: 640 },
});

test("窄螢幕的提示不溢出，備份連結可到達資料頁", async ({ page }) => {
	test.setTimeout(90_000);
	await page.route("**/api/session", (route) =>
		route.fulfill({
			json: { authEnabled: true, user: null, signInMethods: { google: true, emailPassword: false } },
		}),
	);
	await page.addInitScript((roster) => {
		localStorage.setItem("matchmaker:roster:v1", roster);
	}, JSON.stringify({ version: 1, players: [PLAYER] }));

	for (const { prefix, text, dataTitle } of [
		{ prefix: "", text: zh.players.idleStorage, dataTitle: zh.matchmakerData.page.title },
		{ prefix: "/en", text: en.players.idleStorage, dataTitle: en.matchmakerData.page.title },
	]) {
		await page.goto(`${prefix}/matchmaker/players`);
		const main = page.getByRole("main");
		await expect(main.getByText(text.message, { exact: true })).toBeVisible();
		const backup = main.getByRole("link", { name: text.backup, exact: true });
		const signIn = main.getByRole("link", { name: text.signIn, exact: true });
		await expect(signIn).toBeVisible();
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

		const [backupBox, signInBox] = [(await backup.boundingBox())!, (await signIn.boundingBox())!];
		expect(Math.min(backupBox.height, signInBox.height)).toBeGreaterThanOrEqual(44);
		// 同一列：登入連結晚一點出現時，下方的名單不會跟著移動
		expect(signInBox.y).toBe(backupBox.y);
		await backup.click();
		await expect(page).toHaveURL(`${prefix}/matchmaker/data`, { timeout: NAVIGATION_TIMEOUT });
		await expect(page.getByRole("heading", { level: 1, name: dataTitle, exact: true })).toBeVisible();
	}
});
