import { expect, test } from "@playwright/test";
import type { Browser, Locator, Page } from "@playwright/test";

import { tocItems } from "@/data/guide/tocItems";
import zh from "@/messages/zh-TW.json";

// 首頁進場動畫的瀏覽器驗收：首屏在 JavaScript 載入前就看得到；減少動態時首屏、章節分隔與指南段落
// 自第一次繪製起就停在終點狀態。media query 與行內樣式的優先順序只有真實瀏覽器驗得到。
// 不使用固定時間等待：一律靠 CSS 狀態或 hydration 旗標。

const HYDRATION_TIMEOUT_MS = 15_000;
const HERO_ITEM_COUNT = 5;
const GUIDE_SECTION_COUNT = 13;
const TOLERANCE_PX = 1;

// Hero 沒有 id 可定位，以唯一的 h1 往上找最近的 <section>
function heroSection(page: Page): Locator {
	return page.getByRole("heading", { level: 1 }).locator("xpath=ancestor::section[1]");
}

// 首屏五個進場項目（標章、主標題、副標、統計、CTA）是 h1 與它的兄弟元素
async function getHeroItems(page: Page): Promise<Locator[]> {
	const items = page.getByRole("heading", { level: 1 }).locator("xpath=../*");
	await expect(items).toHaveCount(HERO_ITEM_COUNT);
	return items.all();
}

// 元素連同所有祖先的不透明度乘積；Playwright 把 opacity: 0 視為可見，不能只用 toBeVisible
async function readEffectiveOpacity(locator: Locator): Promise<number> {
	return locator.evaluate((element) => {
		let opacity = 1;
		for (let current: Element | null = element; current; current = current.parentElement) {
			opacity *= Number(getComputedStyle(current).opacity);
		}
		return opacity;
	});
}

async function expectOpaque(locator: Locator, name: string): Promise<void> {
	expect(await readEffectiveOpacity(locator), `${name}的不透明度`).toBeCloseTo(1);
}

// 終點狀態：不透明且沒有位移
async function expectAtRest(locator: Locator, name: string): Promise<void> {
	await expect(locator, `${name}的位移`).toHaveCSS("transform", "none");
	await expectOpaque(locator, name);
}

async function expectHeroContentVisible(page: Page): Promise<void> {
	const hero = heroSection(page);
	const texts = [
		zh.home.heroBadge,
		zh.home.heroSubtitle,
		zh.home.statPlayersLabel,
		zh.home.statCourtLabel,
		zh.home.statPointsLabel,
	];
	for (const text of texts) {
		await expect(hero.getByText(text, { exact: true })).toBeVisible();
	}
	await expect(hero.getByRole("link", { name: zh.home.tourCta, exact: true })).toBeVisible();
}

// App Router hydration 後會在 history.state 寫入內部旗標 __NA；減少動態時沒有位移可等，只能用它判斷
async function waitForHydration(page: Page): Promise<void> {
	await page.waitForFunction(
		() => (window.history.state as { __NA?: boolean } | null)?.__NA === true,
		undefined,
		{ timeout: HYDRATION_TIMEOUT_MS },
	);
}

// 以減少動態開啟首頁，JavaScript 關與開各跑一次：前者驗伺服器輸出，後者驗 hydration 之後
async function forEachReducedMotionHome(
	browser: Browser,
	run: (page: Page, condition: string) => Promise<void>,
): Promise<void> {
	for (const javaScriptEnabled of [false, true]) {
		const context = await browser.newContext({ reducedMotion: "reduce", javaScriptEnabled });
		try {
			const page = await context.newPage();
			await page.goto("/");
			if (javaScriptEnabled) await waitForHydration(page);
			await run(page, javaScriptEnabled ? "啟用 JavaScript 時" : "關閉 JavaScript 時");
		} finally {
			await context.close();
		}
	}
}

test.describe("首頁進場動畫", () => {
	test("關閉 JavaScript 時首頁首屏內容可見", async ({ browser }) => {
		const context = await browser.newContext({ javaScriptEnabled: false });
		try {
			const page = await context.newPage();
			await page.goto("/");

			for (const [index, item] of (await getHeroItems(page)).entries()) {
				await expectOpaque(item, `首屏第 ${index + 1} 項`);
			}
			await expectHeroContentVisible(page);
		} finally {
			await context.close();
		}
	});

	test("首頁首屏進場播完後內容可見且回到原位", async ({ page }) => {
		await page.goto("/");

		for (const [index, item] of (await getHeroItems(page)).entries()) {
			// 位移由 motion 在 hydration 後才播放，dev server 首次編譯時可能超過預設 5 秒
			await expect(item).toHaveCSS("transform", "none", { timeout: HYDRATION_TIMEOUT_MS });
			await expectOpaque(item, `首屏第 ${index + 1} 項`);
		}
		await expectHeroContentVisible(page);
	});

	test("減少動態時首頁首屏不位移且裝飾動畫停止", async ({ browser }) => {
		await forEachReducedMotionHome(browser, async (page, condition) => {
			for (const [index, item] of (await getHeroItems(page)).entries()) {
				await expectAtRest(item, `${condition}首屏第 ${index + 1} 項`);
			}

			const hero = heroSection(page);
			const arrow = hero.locator(".animate-bounce-down");
			for (const decoration of [hero.locator(".animate-float-ball"), arrow]) {
				const animationCount = await decoration.evaluate((element) => element.getAnimations().length);
				expect(animationCount, `${condition}裝飾元素的動畫數`).toBe(0);
			}

			const heroBox = await hero.boundingBox();
			const arrowBox = await arrow.boundingBox();
			expect(heroBox, `${condition}首屏應有外框`).not.toBeNull();
			expect(arrowBox, `${condition}向下箭頭應有外框`).not.toBeNull();
			const heroCenter = heroBox!.x + heroBox!.width / 2;
			const arrowCenter = arrowBox!.x + arrowBox!.width / 2;
			expect(
				Math.abs(arrowCenter - heroCenter),
				`${condition}向下箭頭與首屏中心的距離`,
			).toBeLessThanOrEqual(TOLERANCE_PX);
		});
	});

	test("減少動態時章節分隔直接以終點狀態顯示", async ({ browser }) => {
		await forEachReducedMotionHome(browser, async (page, condition) => {
			for (const title of [zh.guide.part01Title, zh.guide.part02Title, zh.guide.part03Title]) {
				const divider = page
					.getByRole("heading", { level: 2, name: title, exact: true })
					.locator("xpath=..");
				await expectAtRest(divider, `${condition}章節分隔「${title}」`);
			}
		});
	});

	test("減少動態時指南段落直接以終點狀態顯示", async ({ browser }) => {
		// 清單長度不對時直接失敗，避免零比對就通過
		expect(tocItems).toHaveLength(GUIDE_SECTION_COUNT);

		await forEachReducedMotionHome(browser, async (page, condition) => {
			for (const { id } of tocItems) {
				await expectAtRest(page.locator(`#${id}`), `${condition}指南段落 #${id}`);
			}
		});
	});
});
