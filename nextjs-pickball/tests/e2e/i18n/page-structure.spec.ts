import { test, expect } from "@playwright/test";
import type { APIRequestContext, Locator, Page } from "@playwright/test";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";

// 公開頁的 main、h1、跳到主要內容與標誌連結。

const RESULT_PAGE_PATTERN = /^(\/en)?\/quiz\/type\/./;

/** 公開頁取自網站地圖，新增公開頁時自動納入；球友類型結果頁共用同一個路由，每個語系取一頁。 */
async function readPagePaths(request: APIRequestContext): Promise<string[]> {
	const sitemap = await (await request.get("/sitemap.xml")).text();
	const paths = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => new URL(url).pathname);
	const isRepeatedResult = (path: string) => {
		const prefix = RESULT_PAGE_PATTERN.exec(path);
		if (prefix === null) return false;
		return paths.find((other) => RESULT_PAGE_PATTERN.exec(other)?.[1] === prefix[1]) !== path;
	};
	// 不在網站地圖內的公開頁
	return [...paths.filter((path) => !isRepeatedResult(path)), "/login", "/en/login", "/live", "/en/live"];
}

/** 等 React 接管頁面：React 處理到元素時會在上面掛自己的屬性。 */
async function waitForHydration(page: Page, element: Locator): Promise<void> {
	await expect(element).toHaveCount(1);
	await expect
		.poll(() => element.evaluate((node) => Object.keys(node).some((key) => key.startsWith("__reactProps"))))
		.toBe(true);
}

/** 指定座標最上層的元素是否屬於 link */
async function hitsLink(link: Locator, x: number, y: number): Promise<boolean> {
	return link.evaluate(
		(element, point) => document.elementFromPoint(point.x, point.y)?.closest("a") === element,
		{ x, y },
	);
}

async function boxOf(locator: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
	const box = await locator.boundingBox();
	if (box === null) throw new Error("元素沒有版面位置");
	return box;
}

test("每個公開頁恰有一個 main 與一個 h1", async ({ page, request }) => {
	// 二十多頁首次編譯較慢
	test.setTimeout(240_000);
	const paths = await readPagePaths(request);
	expect(paths.length).toBeGreaterThanOrEqual(28);
	expect(new Set(paths).size).toBe(paths.length);
	for (const path of paths) {
		await page.goto(path);
		// 伺服器輸出已有 main 與 h1，接管後的畫面可能不同，所以先等接管再檢查
		await waitForHydration(page, page.locator("body > a").first());
		if (path.endsWith("/live")) {
			const { unavailableTitle } = (path.startsWith("/en") ? en : zh).liveBoard;
			await expect(page.getByRole("heading", { level: 1, name: unavailableTitle, exact: true })).toBeVisible();
		}
		// 對戰分配各頁資料就緒後才有 h1，等它出現再數 main
		await expect(page.locator("main h1"), `${path} 的 h1 在 main 內且有文字`).toHaveText(/\S/);
		await expect(page.locator("h1"), `${path} 的 h1`).toHaveCount(1);
		await expect(page.locator("main"), `${path} 的 main`).toHaveCount(1);
	}
});

async function openAndPressTab(page: Page, path: string, linkName: string): Promise<Locator> {
	await page.goto(path);
	const link = page.getByRole("link", { name: linkName, exact: true });
	// 事件接上之前按 Enter，瀏覽器會照一般錨點處理而改掉網址
	await waitForHydration(page, link);
	await page.keyboard.press("Tab");
	await expect(link).toBeFocused();
	return link;
}

test("第一次按 Tab 出現跳到主要內容，按下後焦點在 main 且不被導覽列蓋住", async ({ page, request }) => {
	// JavaScript 停用時靠這個錨點跳轉
	expect(await (await request.get("/quiz")).text()).toContain('id="main-content"');

	// 視窗矮，/matchmaker/data 才捲得動；該頁的上內距在 main 之外，捲動位置只能靠 main 的 scroll-margin-top
	await page.setViewportSize({ width: 1280, height: 400 });
	const cases = [
		{ path: "/quiz", linkName: zh.navbar.skipToContent, hasVisibleHeading: true },
		{ path: "/matchmaker/data", linkName: zh.navbar.skipToContent, hasVisibleHeading: true },
		{ path: "/en/scoreboard", linkName: en.navbar.skipToContent, hasVisibleHeading: false },
		{ path: "/tour", linkName: zh.navbar.skipToContent, hasVisibleHeading: false },
	];
	for (const { path, linkName, hasVisibleHeading } of cases) {
		const link = await openAndPressTab(page, path, linkName);
		await expect(link).toBeInViewport({ ratio: 1 });
		const box = await boxOf(link);
		expect(await hitsLink(link, box.x + box.width / 2, box.y + box.height / 2), `${path} 的連結在最上層`).toBe(
			true,
		);
		const main = page.locator("main");
		if (path === "/matchmaker/data") {
			await expect(main.locator("h1")).toBeVisible();
			await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
			expect(await page.evaluate(() => window.scrollY), "頁面已往下捲").toBeGreaterThan(200);
		}
		const url = page.url();

		await page.keyboard.press("Enter");

		await expect(main, path).toBeFocused();
		await expect(main, `${path} 的 main 不畫焦點框`).toHaveCSS("outline-style", "none");
		expect(page.url()).toBe(url);
		expect((await boxOf(link)).width, `${path} 的連結已收起`).toBeLessThanOrEqual(1);
		if (hasVisibleHeading) {
			const header = await boxOf(page.locator("body > header"));
			await expect(main.locator("h1"), `${path} 的標題在畫面內`).toBeInViewport({ ratio: 1 });
			expect((await boxOf(main.locator("h1"))).y, `${path} 的標題在導覽列以下`).toBeGreaterThanOrEqual(
				header.y + header.height,
			);
		}
	}
});

test("窄螢幕的標誌連結有品牌名稱且點擊範圍放大", async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 667 });
	for (const { path, messages } of [
		{ path: "/", messages: zh },
		{ path: "/en", messages: en },
	]) {
		await page.goto(path);
		const header = page.locator("body > header");
		const logo = header.getByRole("link", { name: messages.navbar.brand, exact: true });
		await expect(logo).toBeVisible();
		const icon = await boxOf(logo.locator("svg"));
		const centerX = icon.x + icon.width / 2;
		const centerY = icon.y + icon.height / 2;
		const points: [string, number, number][] = [
			["左 14px", icon.x - 14, centerY],
			["右 3px", icon.x + icon.width + 3, centerY],
			["上 13px", centerX, icon.y - 13],
			["下 13px", centerX, icon.y + icon.height + 13],
		];
		for (const [label, x, y] of points) {
			expect(await hitsLink(logo, x, y), `${path} 標誌${label}`).toBe(true);
		}
		const home = header.getByRole("navigation").getByRole("link", { name: messages.navbar.links.home, exact: true });
		const homeBox = await boxOf(home);
		expect(await hitsLink(home, homeBox.x + 1, homeBox.y + homeBox.height / 2), `${path} 首頁連結沒有被蓋住`).toBe(
			true,
		);
	}
});
