import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";
import zh from "../../../messages/zh-TW.json";
import { AUTH_SKIP_REASON, storageStatePath } from "../helpers/storage-state";
import { readTestAccount } from "../helpers/test-account";
import { clearTestAccountUserData } from "../helpers/user-data";

// dev server 首次編譯路由與 session 回應都可能超過預設 5 秒
const TIMEOUT = 15_000;
const PLAYERS_PAGE = "/matchmaker/players";

test.skip(() => !existsSync(storageStatePath), AUTH_SKIP_REASON);
// 由訪客開始：登入產生的是獨立的 session，不影響共用的 storage state
test.use({ storageState: { cookies: [], origins: [] } });

test("訪客由參賽者頁登入後回到原頁並看到匯入提示", async ({ page }) => {
	test.setTimeout(90_000);
	clearTestAccountUserData();
	const account = readTestAccount();
	if (account === null) throw new Error("storage state 存在卻讀不到測試帳密");

	await page.goto("/quiz");
	await page.evaluate(() => {
		const player = {
			id: "p1",
			name: "Amy",
			gender: "female",
			colorFrom: "#0E6B63",
			colorTo: "#134E4A",
			rating: 3,
			restCount: 0,
			gamesPlayed: 0,
			isActive: true,
			createdAt: "2026-01-01T00:00:00.000Z",
		};
		window.localStorage.setItem("matchmaker:roster:v1", JSON.stringify({ version: 1, players: [player] }));
	});

	await page.goto(PLAYERS_PAGE);
	await expect(page.getByText("Amy").first()).toBeVisible({ timeout: TIMEOUT });
	await page.locator("header").getByRole("link", { name: zh.account.signIn }).click({ timeout: TIMEOUT });
	await expect(page).toHaveURL(`/login?from=${PLAYERS_PAGE}`, { timeout: TIMEOUT });

	await page.getByLabel(zh.login.email).fill(account.email, { timeout: TIMEOUT });
	await page.getByLabel(zh.login.password).fill(account.password);
	await page.getByRole("main").getByRole("button", { name: zh.account.signIn, exact: true }).click();

	await expect(page).toHaveURL(PLAYERS_PAGE, { timeout: TIMEOUT });
	await expect(page.getByTestId("local-import-notice")).toBeVisible({ timeout: TIMEOUT });
});
