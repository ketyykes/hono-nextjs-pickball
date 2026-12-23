import { expect, test } from "@playwright/test";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";

// 開團文產生器：填寫、複製、貼回點名的完整流程，以及 320 寬的版面。

const LOCALES = [
	{ path: "/signup-post", roster: "/matchmaker/players", messages: zh },
	{ path: "/en/signup-post", roster: "/en/matchmaker/players", messages: en },
] as const;

test("填好開團文並複製，貼回點名後只取出名單上的人", async ({ page, context }) => {
	await context.grantPermissions(["clipboard-read", "clipboard-write"]);
	for (const { path, roster, messages } of LOCALES) {
		const { signupPost: text, players } = messages;
		await page.goto(path);
		await page.getByLabel(text.title, { exact: true }).fill("3 Dinks");
		await page.getByLabel(text.place, { exact: true }).fill("3 Main St");
		await page.getByLabel(text.host, { exact: true }).fill("Amy");
		await page.getByLabel(text.capacity, { exact: true }).selectOption("6");
		await page.getByRole("button", { name: text.copy, exact: true }).click();
		await expect(page.getByRole("status")).toHaveText(text.copied);
		const copied = await page.evaluate(() => navigator.clipboard.readText());
		expect(copied).toBe(await page.getByLabel(text.preview, { exact: true }).inputValue());

		await page.getByRole("link", { name: text.nextStepLink, exact: true }).click();
		await expect(page).toHaveURL((url) => url.pathname === roster);
		await page.getByRole("button", { name: players.rollCall.trigger, exact: true }).click();
		await page.getByLabel(players.rollCall.textLabel, { exact: true }).fill(copied.replace("\n2.", "\n2. Bob"));
		await page.getByRole("button", { name: players.rollCall.preview, exact: true }).click();
		const dialog = page.getByRole("dialog");
		await expect(dialog.getByRole("checkbox")).toHaveCount(2);
		await expect(dialog.getByRole("checkbox", { name: "Amy", exact: true })).toBeChecked();
		await expect(dialog.getByRole("checkbox", { name: "Bob", exact: true })).toBeChecked();
		await dialog.getByRole("button", { name: players.rollCall.confirm, exact: true }).click();
		await expect(dialog).toBeHidden();

		// 每週開團的主揪已有名單，下一步仍要找得到點名按鈕
		await page.goto(path);
		await page.getByRole("link", { name: text.nextStepLink, exact: true }).click();
		await expect(page.getByRole("button", { name: players.rollCall.trigger, exact: true })).toBeVisible();
		await page.evaluate(() => localStorage.clear());
	}
});

test("手機寬度可填寫且不溢出，重新整理後內容還在", async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	for (const { path, messages } of LOCALES) {
		const text = messages.signupPost;
		await page.goto(path);
		const place = page.getByLabel(text.place, { exact: true });
		await place.fill("A".repeat(60));
		await expect(page.getByLabel(text.preview, { exact: true })).toHaveValue(/A{60}/);
		const width = await page.evaluate(() => ({
			scroll: document.documentElement.scrollWidth,
			client: document.documentElement.clientWidth,
		}));
		expect(width.scroll, path).toBeLessThanOrEqual(width.client);

		await page.reload();
		await expect(place).toHaveValue("A".repeat(60));

		// 年份多打一碼時，桌機瀏覽器會送出五位數的年份；頁面要照常運作
		const date = page.getByLabel(text.date, { exact: true });
		await date.evaluate((input: HTMLInputElement) => {
			Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, "20266-12-26");
			input.dispatchEvent(new Event("input", { bubbles: true }));
		});
		await expect(date).toHaveValue("20266-12-26");
		await expect(page.getByText(text.dateMissing, { exact: true })).toBeVisible();
		await expect(page.getByLabel(text.preview, { exact: true })).toHaveValue(/A{60}/);
	}
});
