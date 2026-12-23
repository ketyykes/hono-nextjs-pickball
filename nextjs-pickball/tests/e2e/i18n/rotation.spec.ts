import { expect, test } from "@playwright/test";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { waitForHydration } from "../helpers/hydration";

// 雙打輪轉表：展開哪張印哪張，以及手機寬度的版面。只在 i18n project（Chromium）執行，因為只有 Chromium 能輸出 PDF。

const LOCALES = [
	{ home: "/matchmaker", path: "/rotation", text: zh.rotation, entry: zh.matchStage.emptyStage.rotationLink },
	{ home: "/en/matchmaker", path: "/en/rotation", text: en.rotation, entry: en.matchStage.emptyStage.rotationLink },
] as const;

const MARGIN = { top: "1cm", right: "1cm", bottom: "1cm", left: "1cm" };

/** 每一頁各有一個 /Type /Page 物件；/Type /Pages 是頁面樹，不算。 */
function pageCount(pdf: Buffer): number {
	return pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length ?? 0;
}

test("只印出展開的輪轉表，13 人的表印成一頁", async ({ page }) => {
	for (const { path, text } of LOCALES) {
		const title = text.players.replace("{players}", "13");
		await page.emulateMedia({ media: "screen" });
		await page.goto(path);
		const jump = page.getByRole("navigation", { name: text.jumpLabel });
		const hint = page.getByText(text.printHint, { exact: true });
		await jump.getByRole("link", { name: title, exact: true }).click();
		const section = page.locator("#p13");
		await expect(section).toBeInViewport();

		// 還沒展開就列印：紙上留下提示，不會只有標題
		await page.emulateMedia({ media: "print" });
		await expect(hint).toBeVisible();
		await page.emulateMedia({ media: "screen" });

		await section.locator("summary").click();
		const names = section.locator('[data-print="rotation-names"]');
		await expect(section.locator('[data-print="rotation-rounds"] > li').last()).toBeVisible();
		await expect(names).toBeHidden();

		await page.emulateMedia({ media: "print" });
		await expect(page.locator("h2:visible")).toHaveText([title]);
		await expect(page.locator("details:visible")).toHaveCount(1);
		await expect(names).toBeVisible();
		for (const hidden of [
			page.locator("body > header"),
			jump,
			hint,
			page.getByRole("button", { name: text.print, exact: true }),
			page.getByRole("link", { name: text.nextStepLink, exact: true }),
		]) {
			await expect(hidden).toBeHidden();
		}
		for (const format of ["A4", "Letter"]) {
			expect(pageCount(await page.pdf({ format, margin: MARGIN })), `${path} ${format}`).toBe(1);
		}
	}
});

test("連續開啟輪轉表頁都正常顯示，頁尾按鈕前往對戰分配", async ({ context }) => {
	for (const { home, path, text } of LOCALES) {
		for (let visit = 1; visit <= 5; visit += 1) {
			const page = await context.newPage();
			const errors: string[] = [];
			page.on("pageerror", (error) => errors.push(error.message));
			// 被錯誤頁接住的錯誤只會寫到 console，不會觸發 pageerror
			page.on("console", (message) => {
				if (message.type() === "error" && message.text().includes("Slot failed")) errors.push(message.text());
			});
			await page.goto(path);
			const nextStep = page.getByRole("link", { name: text.nextStepLink, exact: true });
			// 接管前點擊會以一般連結換頁，檢查不到 hydration 的錯誤
			await waitForHydration(nextStep);
			await expect(page.getByRole("heading", { level: 1 }), `${path} 第 ${visit} 次`).toHaveText(text.heading);
			await nextStep.click();
			await expect(page, `${path} 第 ${visit} 次`).toHaveURL((url) => url.pathname === home);
			expect(errors, `${path} 第 ${visit} 次`).toEqual([]);
			await page.close();
		}
	}
});

test("展開兩張表時各印一頁", async ({ page }) => {
	for (const { path } of LOCALES) {
		await page.goto(path);
		const tables = page.locator("#p8 details");
		await tables.nth(0).locator("summary").click();
		await tables.nth(1).locator("summary").click();
		await expect(tables.nth(1).locator('[data-print="rotation-rounds"]')).toBeVisible();
		expect(pageCount(await page.pdf({ format: "A4", margin: MARGIN })), path).toBe(2);
	}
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
