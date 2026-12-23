import { expect, test } from "@playwright/test";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";

// 雙打輪轉表：展開哪張印哪張，以及手機寬度的版面。只在 i18n project（Chromium）執行，因為只有 Chromium 能輸出 PDF。

const LOCALES = [
	{ home: "/matchmaker", path: "/rotation", text: zh.rotation, entry: zh.matchStage.emptyStage.rotationLink },
	{ home: "/en/matchmaker", path: "/en/rotation", text: en.rotation, entry: en.matchStage.emptyStage.rotationLink },
] as const;

test("只印出展開的輪轉表，13 人的表印成一頁", async ({ page }) => {
	const title = zh.rotation.players.replace("{players}", "13");
	await page.goto("/rotation");
	await page.getByRole("navigation", { name: zh.rotation.jumpLabel }).getByRole("link", { name: title, exact: true }).click();
	const section = page.locator("#p13");
	await expect(section).toBeInViewport();
	await section.locator("summary").click();
	const names = section.locator('[data-print="rotation-names"]');
	await expect(section.locator('[data-print="rotation-rounds"] > li').last()).toBeVisible();
	await expect(names).toBeHidden();

	await page.emulateMedia({ media: "print" });
	await expect(page.locator("h2:visible")).toHaveText([title]);
	await expect(page.locator("details:visible")).toHaveCount(1);
	await expect(names).toBeVisible();
	await expect(page.locator("body > header")).toBeHidden();
	const pdf = await page.pdf({ format: "A4", margin: { top: "1cm", right: "1cm", bottom: "1cm", left: "1cm" } });
	// 每一頁各有一個 /Type /Page 物件；/Type /Pages 是頁面樹，不算
	expect(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
});

test("從對戰頁進入輪轉表，手機寬度展開後不溢出", async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	for (const { home, path, text, entry } of LOCALES) {
		await page.goto(home);
		await page.getByRole("link", { name: entry, exact: true }).click();
		await expect(page).toHaveURL((url) => url.pathname === path);
		await expect(page.getByRole("heading", { level: 1, name: text.heading, exact: true })).toBeVisible();

		await page.locator("details").evaluateAll((elements) => {
			for (const element of elements) (element as HTMLDetailsElement).open = true;
		});
		await expect(page.locator('#p16 [data-print="rotation-rounds"] > li').last()).toBeVisible();
		await expect(page.locator('[data-print="rotation-names"]:visible')).toHaveCount(0);
		const width = await page.evaluate(() => ({
			scroll: document.documentElement.scrollWidth,
			client: document.documentElement.clientWidth,
		}));
		expect(width.scroll, path).toBeLessThanOrEqual(width.client);
	}
});
