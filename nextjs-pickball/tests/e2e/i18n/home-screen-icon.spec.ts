import { expect, test } from "@playwright/test";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";

test("頁面提供主畫面圖示與名稱，不要求以網頁 App 開啟", async ({ page, request }) => {
	test.setTimeout(90_000);
	for (const { path, name } of [
		{ path: "/", name: zh.site.homeScreenName },
		{ path: "/en", name: en.site.homeScreenName },
		{ path: "/en/scoreboard", name: en.site.homeScreenName },
	]) {
		await page.goto(path);
		// 不限定 head：動態頁的 metadata 可能串流到 body
		for (const meta of ["application-name", "apple-mobile-web-app-title"]) {
			await expect(page.locator(`meta[name="${meta}"]`), `${path} ${meta}`).toHaveAttribute("content", name);
		}
		await expect(page.locator('meta[name$="mobile-web-app-capable"], link[rel="manifest"]'), path).toHaveCount(0);

		const href = await page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
		const icon = await request.get(href!, { maxRedirects: 0 });
		expect(icon.status(), path).toBe(200);
		expect(icon.headers()["content-type"], path).toContain("image/png");
	}
});
