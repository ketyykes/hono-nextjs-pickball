import { test, expect } from "@playwright/test";

// 兩個語系的索引與語系宣告。每個頁面先確認 200 再查 meta：Next 會替 404 回應自動加 noindex，
// 沒有先確認頁面存在就會誤判。hreflang 由中間件的 Link 回應標頭提供，用 request 取原始標頭。

interface PublicPage {
	path: string;
	locale: "zh-TW" | "en";
}

const PUBLIC_PATHS = ["/", "/quiz", "/tour", "/scoreboard", "/matchmaker"] as const;

function withLocalePrefix(path: string, prefix: string): string {
	if (prefix === "") return path;
	return path === "/" ? prefix : `${prefix}${path}`;
}

const PUBLIC_PAGES: PublicPage[] = [
	...PUBLIC_PATHS.map((path): PublicPage => ({ path, locale: "zh-TW" })),
	...PUBLIC_PATHS.map((path): PublicPage => ({ path: withLocalePrefix(path, "/en"), locale: "en" })),
];

const NOINDEX_PATHS = ["/login", "/en/login", "/health", "/en/health"];

const OG_LOCALES = {
	"zh-TW": { locale: "zh_TW", alternate: "en_US" },
	en: { locale: "en_US", alternate: "zh_TW" },
} as const;

const HREFLANG_PATTERN = /<([^>]+)>;\s*rel="alternate";\s*hreflang="([^"]+)"/g;

function parseHreflang(link: string): Record<string, string> {
	const entries: Record<string, string> = {};
	for (const match of link.matchAll(HREFLANG_PATTERN)) {
		entries[match[2]] = new URL(match[1]).pathname;
	}
	return entries;
}

test.describe("索引與語系宣告", () => {
	test("兩個語系的公開頁皆不帶 noindex，登入與健康檢查頁仍帶", async ({ page }) => {
		test.setTimeout(120_000);
		for (const { path } of PUBLIC_PAGES) {
			const response = await page.goto(path);
			expect(response?.status(), `${path} 狀態碼`).toBe(200);
			await expect(
				page.locator('meta[name="robots"][content*="noindex"]'),
				`${path} 不應帶 noindex`,
			).toHaveCount(0);
		}

		for (const path of NOINDEX_PATHS) {
			const response = await page.goto(path);
			expect(response?.status(), `${path} 狀態碼`).toBe(200);
			await expect(page.locator('meta[name="robots"]'), `${path} 應帶 noindex`).toHaveAttribute(
				"content",
				/noindex/,
			);
		}
	});

	test("頁面依語系輸出 og:locale 與替代語系", async ({ page }) => {
		test.setTimeout(120_000);
		for (const { path, locale } of PUBLIC_PAGES) {
			const response = await page.goto(path);
			expect(response?.status(), `${path} 狀態碼`).toBe(200);
			const expected = OG_LOCALES[locale];
			await expect(
				page.locator('meta[property="og:locale"]'),
				`${path} 的 og:locale 應為 ${expected.locale}`,
			).toHaveAttribute("content", expected.locale);
			await expect(
				page.locator('meta[property="og:locale:alternate"]'),
				`${path} 的 og:locale:alternate 應為 ${expected.alternate}`,
			).toHaveAttribute("content", expected.alternate);
		}
	});

	test("回應帶兩個語系與 x-default 的 hreflang Link 標頭", async ({ request }) => {
		const cases = [
			{ path: "/", zh: "/", en: "/en" },
			{ path: "/en", zh: "/", en: "/en" },
			{ path: "/en/matchmaker", zh: "/matchmaker", en: "/en/matchmaker" },
		];
		for (const { path, zh, en } of cases) {
			const response = await request.get(path);
			expect(response.status(), `${path} 狀態碼`).toBe(200);
			const link = response.headers()["link"] ?? "";
			expect(parseHreflang(link), `${path} 的 link 標頭：${link}`).toEqual({
				"zh-TW": zh,
				en,
				"x-default": zh,
			});
		}
	});
});
