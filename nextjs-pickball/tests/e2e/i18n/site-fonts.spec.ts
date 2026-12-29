import { expect, test } from "@playwright/test";

// 本站用字的字型：中文頁只下載一個中文字型檔，英文頁只下載語言名稱那一小份。

/** 套件的中文分片以數字編號 */
const PACKAGE_SLICE = /noto-sans-tc-\d+-wght/;
const SITE_FONT = /noto-sans-tc-site[.-]/;
const LOCALE_NAME_FONT = /noto-sans-tc-locale-name[.-]/;

for (const { path, usesSiteFont } of [
	{ path: "/", usesSiteFont: true },
	{ path: "/rulings", usesSiteFont: true },
	{ path: "/warmup", usesSiteFont: true },
	{ path: "/en", usesSiteFont: false },
	{ path: "/en/rulings", usesSiteFont: false },
] as const) {
	test(`${path} 不下載套件的中文分片`, async ({ page }) => {
		test.setTimeout(90_000);
		const fonts: string[] = [];
		page.on("request", (request) => {
			if (request.url().includes(".woff2")) fonts.push(decodeURIComponent(request.url()));
		});
		await page.goto(path);
		// 捲到底，讓折疊或進場動畫的內容都用到字型
		await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
		await page.evaluate(() => document.fonts.ready);

		expect(fonts.filter((url) => PACKAGE_SLICE.test(url))).toEqual([]);
		expect(fonts.filter((url) => SITE_FONT.test(url))).toHaveLength(usesSiteFont ? 1 : 0);
		expect(fonts.filter((url) => LOCALE_NAME_FONT.test(url))).toHaveLength(1);
	});
}

test("清單以外的字仍以同一套字型顯示", async ({ page }) => {
	await page.goto("/login");
	await page.evaluate(() => document.fonts.ready);
	const slice = page.waitForRequest((request) => PACKAGE_SLICE.test(request.url()));
	// 球友名字可能有站上沒用過的字
	await page.evaluate(() => {
		const name = document.createElement("p");
		name.textContent = "龘鑫淼";
		document.body.append(name);
	});
	await slice;
});
