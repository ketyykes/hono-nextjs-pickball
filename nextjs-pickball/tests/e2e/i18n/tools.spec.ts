import { expect, test } from "@playwright/test";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { waitForHydration } from "../helpers/hydration";

// 工具總覽頁：連結都能開啟、夠大、窄螢幕不溢出，並能由首頁的兩個入口到達。

const LOCALES = [
	{ prefix: "", messages: zh },
	{ prefix: "/en", messages: en },
] as const;
const MIN_TARGET_HEIGHT = 44;
// 第一次請求總覽頁時，開發伺服器要先編譯，換頁會比預設的 5 秒久
const NAVIGATION_TIMEOUT = 15_000;

test("總覽頁的每個連結都能開啟", async ({ page }) => {
	// 開發伺服器第一次請求每一頁都要編譯
	test.setTimeout(180_000);
	for (const { prefix, messages } of LOCALES) {
		for (const width of [320, 1280]) {
			await page.setViewportSize({ width, height: 800 });
			await page.goto(`${prefix}/tools`);
			await expect(page.getByRole("heading", { level: 1, name: messages.tools.heading, exact: true })).toBeVisible();
			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
			);
			expect(overflow, `${prefix}/tools ${width}`).toBe(0);
			const heights = await page
				.locator("main a")
				.evaluateAll((anchors) => anchors.map((anchor) => anchor.getBoundingClientRect().height));
			expect(Math.min(...heights), `${prefix}/tools ${width}`).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
		}

		const hrefs = await page
			.locator("main section a")
			.evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute("href") ?? ""));
		expect(hrefs.length).toBeGreaterThan(10);
		for (const href of hrefs) {
			expect(href.startsWith("/en/"), href).toBe(prefix === "/en");
			const response = await page.request.get(href, { maxRedirects: 0 });
			expect(response.status(), href).toBe(200);
		}
	}
});

test("首頁的兩個入口都能到達總覽頁", async ({ page }) => {
	test.setTimeout(120_000);
	for (const { prefix, messages } of LOCALES) {
		for (const name of [messages.tools.entryLink, messages.tools.conclusionLink]) {
			await page.goto(prefix || "/");
			const link = page.getByRole("link", { name, exact: true });
			await waitForHydration(link);
			await link.scrollIntoViewIfNeeded();
			expect((await link.boundingBox())?.height ?? 0, name).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
			await link.click();
			await expect(page).toHaveURL(`${prefix}/tools`, { timeout: NAVIGATION_TIMEOUT });
			await expect(page.getByRole("heading", { level: 1, name: messages.tools.heading, exact: true })).toBeVisible();
		}
	}
});

test("點分類連結會捲到該分類，標題不被導覽列蓋住", async ({ page }) => {
	test.setTimeout(60_000);
	await page.setViewportSize({ width: 375, height: 800 });
	for (const { prefix, messages } of LOCALES) {
		await page.goto(`${prefix}/tools`);
		const jumps = page.getByRole("navigation", { name: messages.tools.jumpLabel, exact: true });
		await jumps.getByRole("link", { name: messages.tools.beginnerTitle, exact: true }).click();
		const heading = page.getByRole("heading", { level: 2, name: messages.tools.beginnerTitle, exact: true });
		await expect(heading).toBeInViewport();
		const navbarBottom = await page
			.locator("header")
			.first()
			.evaluate((header) => header.getBoundingClientRect().bottom);
		await expect
			.poll(async () => (await heading.boundingBox())?.y ?? 0, { message: prefix })
			.toBeGreaterThanOrEqual(navbarBottom);
	}
});
