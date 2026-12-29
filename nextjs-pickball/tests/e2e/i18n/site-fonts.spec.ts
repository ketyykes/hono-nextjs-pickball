import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { parseFontFaceRanges } from "@/scripts/site-font-chars";

// 本站用字的字型：中文頁只下載一個中文字型檔，英文頁只下載共用的那一小份。

/** 套件的中文分片以數字編號 */
const PACKAGE_SLICE = /noto-sans-tc-\d+-wght/;
/** 首頁的品牌產地有國旗：這一片宣告了國旗卻沒有字形，瀏覽器仍會下載（15 KB），國旗由系統字型顯示 */
const FLAG_SLICE = /noto-sans-tc-10-wght/;
const SITE_FONT = /noto-sans-tc-site[.-]/;
const SHARED_FONT = /noto-sans-tc-shared[.-]/;

function recordFontRequests(page: Page): string[] {
	const fonts: string[] = [];
	page.on("request", (request) => {
		if (request.url().includes(".woff2")) fonts.push(decodeURIComponent(request.url()));
	});
	return fonts;
}

async function appendText(page: Page, text: string): Promise<void> {
	await page.evaluate(async (content) => {
		const paragraph = document.createElement("p");
		paragraph.textContent = content;
		document.body.append(paragraph);
		// 等排版後才會開始要求字型
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
		await document.fonts.ready;
	}, text);
}

for (const { path: url, usesSiteFont, hasFlags } of [
	{ path: "/", usesSiteFont: true, hasFlags: true },
	{ path: "/rulings", usesSiteFont: true, hasFlags: false },
	{ path: "/warmup", usesSiteFont: true, hasFlags: false },
	{ path: "/en", usesSiteFont: false, hasFlags: true },
	{ path: "/en/rulings", usesSiteFont: false, hasFlags: false },
	{ path: "/en/tour", usesSiteFont: false, hasFlags: false },
] as const) {
	test(`${url} 不下載套件的中文分片`, async ({ page }) => {
		test.setTimeout(90_000);
		const fonts = recordFontRequests(page);
		await page.goto(url);
		// 捲到底，讓進場動畫的內容都用到字型
		await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
		await page.evaluate(() => document.fonts.ready);

		const slices = fonts.filter((font) => PACKAGE_SLICE.test(font));
		expect(slices.filter((font) => !(hasFlags && FLAG_SLICE.test(font)))).toEqual([]);
		expect(fonts.filter((font) => SITE_FONT.test(font))).toHaveLength(usesSiteFont ? 1 : 0);
		expect(fonts.filter((font) => SHARED_FONT.test(font))).toHaveLength(1);
	});
}

test("宣告的每個字都有字形，清單以外的字由套件分片顯示", async ({ page }) => {
	const css = readFileSync(path.join(process.cwd(), "app/site-fonts/site-fonts.css"), "utf-8");
	const declared = parseFontFaceRanges(css).flatMap(({ codePoints }) => [...codePoints]);
	const fonts = recordFontRequests(page);
	await page.goto("/login");

	// 檔案損壞或少了某個字形時，瀏覽器會改向套件分片要這個字
	await appendText(page, String.fromCodePoint(...declared));
	expect(fonts.filter((font) => PACKAGE_SLICE.test(font))).toEqual([]);
	expect(
		await page.evaluate(() =>
			[...document.fonts].filter((face) => face.family.includes("Noto Sans TC Variable") && face.status === "error").length,
		),
	).toBe(0);

	// 球友名字可能有站上沒用過的字
	await appendText(page, "龘");
	await expect.poll(() => fonts.filter((font) => PACKAGE_SLICE.test(font)).length).toBeGreaterThan(0);
});
