import { test, expect } from "@playwright/test";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { SITE_ORIGIN } from "@/lib/site-origin";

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

test.describe("主要網址與網站地圖", () => {
	test("公開頁的主要網址指向自己語系的正式網址且不帶參數", async ({ page }) => {
		test.setTimeout(120_000);
		const cases = [
			{ path: "/", canonical: "/" },
			{ path: "/en", canonical: "/en" },
			{ path: "/en/matchmaker/players", canonical: "/en/matchmaker/players" },
			{ path: "/scoreboard?match=m1", canonical: "/scoreboard" },
			{ path: "/en/scoreboard?match=m1", canonical: "/en/scoreboard" },
		];
		for (const { path, canonical } of cases) {
			const response = await page.goto(path);
			expect(response?.status(), `${path} 狀態碼`).toBe(200);
			const link = page.locator('link[rel="canonical"]');
			await expect(link, `${path} 的主要網址只有一個`).toHaveCount(1);
			const href = (await link.getAttribute("href")) ?? "";
			// Next 對首頁輸出不帶尾斜線的 origin，正規化後再比對
			expect(new URL(href).href, path).toBe(new URL(canonical, SITE_ORIGIN).href);
		}
		const login = await page.goto("/login");
		expect(login?.status()).toBe(200);
		await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
	});

	test("網站地圖與 robots 可直接取得且不經語系路由", async ({ request }) => {
		const sitemap = await request.get("/sitemap.xml", { maxRedirects: 0 });
		expect(sitemap.status()).toBe(200);
		expect(sitemap.headers()["content-type"]).toContain("xml");
		const locations = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
		// 完整清單由 app/sitemap.test.ts 守住，這裡只確認真的輸出且語系前綴正確
		expect(locations).toEqual(
			expect.arrayContaining(["/", "/en", "/scoreboard", "/en/scoreboard"].map((path) => new URL(path, SITE_ORIGIN).href)),
		);
		for (const url of locations) {
			expect(new URL(url).origin, url).toBe(SITE_ORIGIN);
			expect(new URL(url).pathname, url).not.toMatch(/\/(login|live|health)$|^\/zh-TW/);
		}

		const robots = await request.get("/robots.txt", { maxRedirects: 0 });
		expect(robots.status()).toBe(200);
		expect(robots.headers()["content-type"]).toContain("text/plain");
		const robotsText = await robots.text();
		expect(robotsText).toContain(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`);
		expect(robotsText).not.toContain("Disallow");
	});
});

test.describe("社群爬蟲", () => {
	// 關閉 JavaScript：動態頁的 metadata 若串流到 body，不會被 client 搬回 head，才測得出來
	test.use({
		javaScriptEnabled: false,
		userAgent: "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
	});

	test("社群爬蟲取得的 head 含完整的分享預覽標籤且圖片可下載", async ({ page, request }) => {
		test.setTimeout(120_000);
		const zhBase = { siteName: zh.navbar.brand, image: "/share-preview-zh-TW.png" };
		const enBase = { siteName: en.navbar.brand, image: "/share-preview-en.png" };
		const cases = [
			{ path: "/", ...zhBase, meta: zh.site },
			{ path: "/en", ...enBase, meta: en.site },
			{ path: "/scoreboard", ...zhBase, image: "/share/scoreboard-zh-TW.jpg", meta: zh.scoreboard },
			{ path: "/en/bingo", ...enBase, image: "/share/bingo-en.jpg", meta: en.bingo },
			{ path: "/quiz/type/head-chef", ...zhBase, image: "/share/quiz-type-head-chef-zh-TW.jpg", meta: zh.playerTypes.headChef },
			// 子頁沿用對戰分配的圖
			{ path: "/en/matchmaker/players", ...enBase, image: "/share/matchmaker-en.jpg", meta: en.players },
			{ path: "/en/live", ...enBase, meta: en.liveBoard },
		];
		for (const { path, siteName, image, meta } of cases) {
			const response = await page.goto(path);
			expect(response?.status(), `${path} 狀態碼`).toBe(200);
			const expected: Array<[string, string]> = [
				['meta[property="og:type"]', "website"],
				['meta[property="og:site_name"]', siteName],
				['meta[property="og:title"]', meta.metaTitle],
				['meta[property="og:description"]', meta.metaDescription],
				['meta[property="og:image"]', `${SITE_ORIGIN}${image}`],
				['meta[name="twitter:card"]', "summary_large_image"],
				['meta[name="twitter:image"]', `${SITE_ORIGIN}${image}`],
			];
			for (const [selector, content] of expected) {
				await expect(page.locator(`head ${selector}`), `${path} 的 ${selector}`).toHaveAttribute("content", content);
			}
			const file = await request.get(image, { maxRedirects: 0 });
			expect(file.status(), image).toBe(200);
			expect(file.headers()["content-type"], image).toContain(image.endsWith(".png") ? "image/png" : "image/jpeg");
		}
	});
});
