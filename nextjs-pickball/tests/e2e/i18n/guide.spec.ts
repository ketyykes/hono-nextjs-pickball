import { test, expect } from "@playwright/test";
import type { Browser, Locator, Page } from "@playwright/test";

import { shotTerms } from "@/data/guide/shotTerms";
import { shotTermsEn } from "@/data/guide/shotTerms.en";
import { tocItemsEn } from "@/data/guide/tocItems.en";
import { twMarketHeadersEn } from "@/data/guide/twMarketPrices.en";
import en from "@/messages/en.json";
import zhTw from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";

// 英文首頁（指南本體）的瀏覽器驗收：文字語系、缺漏翻譯、關閉 JavaScript 的伺服器輸出、
// 台灣價位標示與窄螢幕版面。期望值一律取自翻譯檔與資料模組，不寫死英文，文案調整時斷言會跟著走。
// 不使用 waitForTimeout：等待一律靠可見性、CSS 狀態或 document.fonts.ready。

const TAG_PATTERN = /<\/?[a-zA-Z][\w-]*>/g;
// 翻譯值沒有被取代時畫面會直接顯示 key 路徑（例如 guide.court.title）
const KEY_PATH_FALLBACK_PATTERN = /\b(guide|home|tour)\.[a-zA-Z]/;
// 幣別符號或代碼後接數字，或數字後接元、塊：指南不得揭露實際金額
const AMOUNT_PATTERNS = [/(NT\$|US\$|\$|NTD|TWD|USD)\s?\d/, /\d[\d,]*\s?(元|塊)/] as const;

const MOBILE_VIEWPORT = { width: 375, height: 800 } as const;
const DESKTOP_VIEWPORT = { width: 1280, height: 800 } as const;
// 子像素與描邊造成的誤差
const TOLERANCE_PX = 1;

// rich text 值（含 <accent>、<strong>）取純文字
function stripTags(value: string): string {
	return value.replace(TAG_PATTERN, "");
}

// 目錄列：含指向第一個錨點 #court 連結的 <nav>（components/guide/TocBar.tsx 以 tocItems 的 id 產生 href）；
// 以產品自己的錨點定位，不依賴頁面上其他 <nav>（navbar、開發工具等）的有無或位置
function tocBar(page: Page): Locator {
	return page.locator('nav:has(a[href="#court"])');
}

// Hero 沒有 id 可定位，以唯一的 h1 往上找最近的 <section>（components/guide/Hero.tsx）
function heroSection(page: Page): Locator {
	return page.getByRole("heading", { level: 1 }).locator("xpath=ancestor::section[1]");
}

// h1 的進場動畫由 motion 在 hydration 後才播放，播完 opacity 為 1，用它確認頁面已 hydrate；
// 不能只等可見性，因為 Playwright 把 opacity: 0 視為可見
async function waitForHydratedHero(page: Page): Promise<void> {
	// gate 以多個 worker 同時打 dev server，首次編譯與 hydration 可能超過預設 5 秒
	await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("opacity", "1", { timeout: 15_000 });
}

// 收集 console error 與未捕捉的例外；next-intl 缺翻譯時以 MISSING_MESSAGE 回報
function collectBrowserErrors(page: Page): string[] {
	const errors: string[] = [];
	page.on("console", (message) => {
		if (message.type() === "error") errors.push(message.text());
	});
	page.on("pageerror", (error) => {
		errors.push(error.message);
	});
	return errors;
}

// 移除 navbar 與非內容節點後的文字與 aria-label。
// navbar 的語系切換鈕會顯示「繁體中文」（各語言以自己的文字書寫），不是漏翻，所以不納入；
// 因此不能直接斷言整個 document.body.innerText
async function readContentText(page: Page): Promise<{ text: string; ariaLabels: string[] }> {
	return page.evaluate(() => {
		const clone = document.body.cloneNode(true) as HTMLElement;
		clone
			.querySelectorAll("header, [role='banner'], script, style, noscript")
			.forEach((node) => node.remove());
		const ariaLabels = Array.from(clone.querySelectorAll("[aria-label]")).map(
			(node) => node.getAttribute("aria-label") ?? "",
		);
		return { text: clone.textContent ?? "", ariaLabels };
	});
}

// 命中的中日韓字元連同前後文列出，失敗時看得出是哪一段
function findCjkSnippets(chunks: readonly string[]): string[] {
	const snippetPattern = new RegExp(`.{0,20}(?:${CJK_PATTERN.source}).{0,20}`, "gu");
	return chunks.flatMap((chunk) => chunk.match(snippetPattern) ?? []);
}

// 關閉 JavaScript 的 context：伺服器輸出本身就必須是完整的英文，不能靠 client 補翻譯
async function withoutJavaScript(browser: Browser, run: (page: Page) => Promise<void>): Promise<void> {
	const context = await browser.newContext({ javaScriptEnabled: false });
	try {
		await run(await context.newPage());
	} finally {
		await context.close();
	}
}

async function readTocLinkHeights(page: Page): Promise<number[]> {
	return tocBar(page)
		.getByRole("link")
		.evaluateAll((links) => links.map((link) => link.getBoundingClientRect().height));
}

// 每個 <text> 的螢幕外框（getBoundingClientRect 已含旋轉）是否都在所屬 <svg> 外框內
async function findTextsOutsideSvg(svg: Locator): Promise<string[]> {
	return svg.evaluate((svgElement, tolerance) => {
		const frame = svgElement.getBoundingClientRect();
		return Array.from(svgElement.querySelectorAll("text"))
			.filter((textElement) => {
				const box = textElement.getBoundingClientRect();
				return (
					box.left < frame.left - tolerance ||
					box.right > frame.right + tolerance ||
					box.top < frame.top - tolerance ||
					box.bottom > frame.bottom + tolerance
				);
			})
			.map((textElement) => (textElement.textContent ?? "").trim());
	}, TOLERANCE_PX);
}

test("英文首頁的 Hero、目錄與三個 Part 標題為英文", async ({ page }) => {
	await page.goto("/en");

	await expect(page.getByRole("heading", { level: 1 })).toHaveText(stripTags(en.home.heroTitle));

	const toc = tocBar(page);
	await expect(toc).toHaveCount(1);
	await expect(toc.getByText(en.home.tocLabel, { exact: true })).toBeVisible();
	await expect(toc.getByRole("link")).toHaveText(tocItemsEn.map((item) => item.label));

	for (const title of [en.guide.part01Title, en.guide.part02Title, en.guide.part03Title]) {
		await expect(page.getByRole("heading", { level: 2, name: title, exact: true })).toBeVisible();
	}
});

test("英文首頁可見文字不含中日韓字元且沒有缺漏翻譯", async ({ page }) => {
	const errors = collectBrowserErrors(page);
	await page.goto("/en");
	await waitForHydratedHero(page);

	// 捲到頁尾，讓 whileInView 的段落都進場並完成 hydration 後的渲染
	await page.getByText(en.guide.footer, { exact: true }).scrollIntoViewIfNeeded();
	await expect(page.getByText(en.guide.footer, { exact: true })).toBeVisible();

	const { text, ariaLabels } = await readContentText(page);
	expect(text.length, "內容文字不應是空的（避免空轉）").toBeGreaterThan(1000);
	expect(findCjkSnippets([text, ...ariaLabels]), "內容與 aria-label 不應含中日韓字元").toEqual([]);
	expect(text).not.toMatch(KEY_PATH_FALLBACK_PATTERN);
	expect(
		errors.filter((message) => message.includes("MISSING_MESSAGE")),
		"console 不應有 MISSING_MESSAGE",
	).toEqual([]);
});

test("關閉 JavaScript 時英文首頁的伺服器輸出為英文", async ({ browser }) => {
	await withoutJavaScript(browser, async (page) => {
		await page.goto("/en");

		await expect(page.getByRole("heading", { level: 1 })).toHaveText(stripTags(en.home.heroTitle));
		await expect(tocBar(page).getByText(en.home.tocLabel, { exact: true })).toBeAttached();
		await expect(page.locator("#court").getByRole("heading", { level: 3 })).toHaveText(
			en.guide.court.title,
		);

		const bodyText = await page.locator("body").innerText();
		expect(bodyText).not.toMatch(KEY_PATH_FALLBACK_PATTERN);
	});
});

test("首頁 HTML 只含當前語系的指南內容，不含互動體驗的翻譯", async ({ request }) => {
	const zhHtml = await (await request.get("/")).text();
	const enHtml = await (await request.get("/en")).text();

	// 先確認各自含有自己語系的內容，否則下面的「不含」可能只是頁面沒渲染
	expect(zhHtml, "/ 含中文擊球術語說明").toContain(shotTerms[0].description);
	expect(enHtml, "/en 含英文擊球術語說明").toContain(shotTermsEn[0].description);

	expect(enHtml, "/en 不含中文擊球術語說明").not.toContain(shotTerms[0].description);
	expect(zhHtml, "/ 不含英文擊球術語說明").not.toContain(shotTermsEn[0].description);

	// 互動體驗的翻譯只能序列化進 /tour。payload 內的 < 會被跳脫，含標籤的 closingTitle 原值不會原樣出現，
	// 所以主要靠不含標籤的 closingLabel 與 backToGuide 判斷；原值與純文字一併檢查不增加成本
	const tourSamples = [
		{ html: zhHtml, values: [zhTw.tour.closingTitle, stripTags(zhTw.tour.closingTitle), zhTw.tour.closingLabel, zhTw.tour.backToGuide] },
		{ html: enHtml, values: [en.tour.closingTitle, stripTags(en.tour.closingTitle), en.tour.closingLabel, en.tour.backToGuide] },
	];
	for (const sample of tourSamples) {
		for (const value of sample.values) {
			expect(sample.html, `首頁 HTML 不應含互動體驗文案：${value}`).not.toContain(value);
		}
	}
});

test("英文首頁的台灣市場段標示台灣價格與 NT$", async ({ page }) => {
	await page.goto("/en");

	const section = page.locator("#tw-market");
	await section.scrollIntoViewIfNeeded();

	// 段落標題是 Section 的 h3（components/guide/shared/Section.tsx）
	const title = section.getByRole("heading", { level: 3 });
	await expect(title).toHaveText(en.guide.twMarket.title);
	await expect(title).toContainText("Taiwan");
	await expect(title).toContainText("NT$");

	const priceHeader = section.getByRole("columnheader", { name: twMarketHeadersEn[1], exact: true });
	await expect(priceHeader).toBeVisible();
	await expect(priceHeader).toContainText("Taiwan");

	await expect(section.getByRole("img").first()).toHaveAccessibleName(/^Taiwan price level/);

	const sectionText = await section.innerText();
	for (const pattern of AMOUNT_PATTERNS) {
		expect(sectionText, "台灣市場段不得出現實際金額").not.toMatch(pattern);
	}
});

test("375px 寬時英文首頁的 Hero 與目錄不造成水平捲動", async ({ page }) => {
	await page.setViewportSize(MOBILE_VIEWPORT);
	await page.goto("/en");
	await waitForHydratedHero(page);

	const hero = heroSection(page);
	const cta = hero.getByRole("link", { name: en.home.tourCta });
	await expect(cta).toBeVisible();
	await page.evaluate(() => document.fonts.ready);

	const overflow = await page.evaluate(() => ({
		scrollWidth: document.documentElement.scrollWidth,
		clientWidth: document.documentElement.clientWidth,
	}));
	expect(overflow.scrollWidth, "頁面不應水平捲動").toBeLessThanOrEqual(overflow.clientWidth);

	const heroParts: Record<string, Locator> = {
		標章: hero.getByText(en.home.heroBadge, { exact: true }),
		標題: hero.getByRole("heading", { level: 1 }),
		CTA: cta,
	};
	for (const prefix of ["statPlayers", "statCourt", "statPoints"] as const) {
		heroParts[`${prefix} 數值`] = hero.getByText(en.home[`${prefix}Value`], { exact: true });
		heroParts[`${prefix} 說明`] = hero.getByText(en.home[`${prefix}Label`], { exact: true });
	}
	for (const [name, locator] of Object.entries(heroParts)) {
		const box = await locator.boundingBox();
		expect(box, `${name} 應有外框`).not.toBeNull();
		expect(box!.x, `${name} 左緣`).toBeGreaterThanOrEqual(-TOLERANCE_PX);
		expect(box!.x + box!.width, `${name} 右緣`).toBeLessThanOrEqual(MOBILE_VIEWPORT.width + TOLERANCE_PX);
	}

	// 目錄列要維持單行（橫向捲動），連結高度與中文版相同
	const enHeights = await readTocLinkHeights(page);
	expect(enHeights).toHaveLength(tocItemsEn.length);

	await page.goto("/");
	await waitForHydratedHero(page);
	const zhHeights = await readTocLinkHeights(page);
	expect(zhHeights.length).toBeGreaterThan(0);

	for (const height of enHeights) {
		expect(Math.abs(height - zhHeights[0]), `英文目錄連結高度 ${height} 應等於中文版 ${zhHeights[0]}`).toBeLessThanOrEqual(
			0.5,
		);
	}
});

test("英文首頁的球場示意圖文字都在圖框內", async ({ page }) => {
	for (const viewport of [DESKTOP_VIEWPORT, MOBILE_VIEWPORT]) {
		await page.setViewportSize(viewport);
		await page.goto("/en");

		const diagram = page.locator("#court").getByRole("img", { name: en.guide.court.diagramLabel });
		await diagram.scrollIntoViewIfNeeded();
		await expect(diagram).toBeVisible();
		await page.evaluate(() => document.fonts.ready);

		const textCount = await diagram.locator("text").count();
		expect(textCount, `${viewport.width}px 示意圖應有文字`).toBeGreaterThan(0);
		expect(await findTextsOutsideSvg(diagram), `${viewport.width}px 寬時超出圖框的文字`).toEqual([]);
	}
});
