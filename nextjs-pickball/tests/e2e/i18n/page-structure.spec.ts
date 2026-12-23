import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";

// 公開頁的 main、h1、跳到主要內容與標誌連結。
// 清單對照 i18n/seo.ts 的 PUBLIC_PATHS（該模組會載入 next-intl 導覽，這裡不匯入），
// 動態結果頁取一個；/login 與 /live 不在網站地圖內，另外列出。
const PAGE_PATHS = [
	"/",
	"/tour",
	"/scoreboard",
	"/quiz",
	"/quiz/daily",
	"/quiz/type",
	"/quiz/type/slow-cooker",
	"/matchmaker",
	"/matchmaker/players",
	"/matchmaker/history",
	"/matchmaker/stats",
	"/matchmaker/data",
	"/login",
	"/live",
] as const;

function englishPath(path: string): string {
	return path === "/" ? "/en" : `/en${path}`;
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

test("每個公開頁恰有一個 main 與一個 h1", async ({ page }) => {
	// 二十多頁首次編譯較慢
	test.setTimeout(240_000);
	for (const path of PAGE_PATHS.flatMap((item) => [item, englishPath(item)])) {
		await page.goto(path);
		await expect(page.locator("main"), `${path} 的 main`).toHaveCount(1);
		await expect(page.locator("h1"), `${path} 的 h1`).toHaveCount(1);
		await expect(page.locator("main h1"), `${path} 的 h1 在 main 內且有文字`).toHaveText(/\S/);
	}
});

async function openAndPressTab(page: Page, path: string, linkName: string): Promise<Locator> {
	await page.goto(path);
	const link = page.getByRole("link", { name: linkName, exact: true });
	await expect(link).toHaveCount(1);
	// 事件接上之前按 Enter，瀏覽器會照一般錨點處理而改掉網址；React 接管元素後會在上面掛自己的屬性
	await expect
		.poll(() => link.evaluate((element) => Object.keys(element).some((key) => key.startsWith("__reactProps"))))
		.toBe(true);
	await page.keyboard.press("Tab");
	await expect(link).toBeFocused();
	return link;
}

test("第一次按 Tab 出現跳到主要內容，按下後焦點在 main 且不被導覽列蓋住", async ({ page }) => {
	const cases = [
		{ path: "/quiz", linkName: zh.navbar.skipToContent },
		{ path: "/en/scoreboard", linkName: en.navbar.skipToContent },
		{ path: "/tour", linkName: zh.navbar.skipToContent },
	];
	for (const { path, linkName } of cases) {
		const link = await openAndPressTab(page, path, linkName);
		await expect(link).toBeInViewport({ ratio: 1 });
		const box = await boxOf(link);
		expect(await hitsLink(link, box.x + box.width / 2, box.y + box.height / 2), `${path} 的連結在最上層`).toBe(
			true,
		);
		const url = page.url();

		await page.keyboard.press("Enter");

		await expect(page.locator("main"), path).toBeFocused();
		expect(page.url()).toBe(url);
		expect((await boxOf(link)).width, `${path} 的連結已收起`).toBeLessThanOrEqual(1);
		if (path === "/quiz") {
			const header = await boxOf(page.locator("body > header"));
			const heading = await boxOf(page.locator("main h1"));
			expect(heading.y).toBeGreaterThanOrEqual(header.y + header.height);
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
