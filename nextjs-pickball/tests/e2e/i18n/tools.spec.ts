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
		}

		const links = page.locator("main a");
		const targets = await links.evaluateAll((anchors) =>
			anchors.map((anchor) => ({
				href: anchor.getAttribute("href") ?? "",
				height: anchor.getBoundingClientRect().height,
			})),
		);
		expect(targets.length).toBeGreaterThan(10);
		for (const { href, height } of targets) {
			expect(height, href).toBeGreaterThanOrEqual(MIN_TARGET_HEIGHT);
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
			await expect(page).toHaveURL(new RegExp(`${prefix}/tools$`));
			await expect(page.getByRole("heading", { level: 1, name: messages.tools.heading, exact: true })).toBeVisible();
		}
	}
});
