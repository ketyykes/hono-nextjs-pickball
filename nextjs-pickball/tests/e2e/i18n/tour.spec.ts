import { test, expect } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";

import en from "@/messages/en.json";
import zhTw from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { LANDSCAPE_VIEWPORTS, NARROW_VIEWPORT, SHORT_PORTRAIT_VIEWPORTS, expectTourFitsNarrowViewport } from "../helpers/tour-narrow-layout";

// 英文互動體驗（/en/tour）的瀏覽器驗收：stage 的區域名稱與標題、缺漏翻譯、入口與返回、
// 關閉 JavaScript 的伺服器輸出，以及 375px 與 320px 窄螢幕下的版面。期望值取自翻譯檔，不寫死英文。
// 不使用 waitForTimeout：等待一律靠可見性、屬性狀態或 document.fonts.ready。

const TAG_PATTERN = /<\/?[a-zA-Z][\w-]*>/g;
// 翻譯值沒有被取代時畫面會直接顯示 key 路徑（例如 tour.skip）
const KEY_PATH_FALLBACK_PATTERN = /\b(guide|home|tour)\.[a-zA-Z]/;
const MOBILE_VIEWPORT = { width: 375, height: 667 } as const;
// 子像素與描邊造成的誤差
const TOLERANCE_PX = 1;
// 常見的直向手機寬度
const RAIL_CHECK_WIDTHS = [360, 375, 390, 412, 430] as const;
// 說明文字與螢幕左右緣的最小距離
const MIN_TEXT_GAP_PX = 16;

type TourKey = keyof typeof en.tour;

interface StageSpec {
	id: string;
	labelKey: TourKey;
	titleKey: TourKey;
}

// 六個 stage 的順序、data-stage-id 與對應的翻譯 key（components/tour/stages/*.tsx）
const STAGES: readonly StageSpec[] = [
	{ id: "court-size", labelKey: "courtSizeLabel", titleKey: "courtSizeTitle" },
	{ id: "player-growth", labelKey: "playersLabel", titleKey: "playersTitle" },
	{ id: "two-bounce", labelKey: "twoBounceLabel", titleKey: "twoBounceTitle" },
	{ id: "kitchen-violation", labelKey: "kitchenLabel", titleKey: "kitchenTitle" },
	{ id: "materials-spectrum", labelKey: "materialsLabel", titleKey: "materialsTitle" },
	{ id: "closing", labelKey: "closingLabel", titleKey: "closingTitle" },
];

// rich text 值（含 <accent>）取純文字
function stripTags(value: string): string {
	return value.replace(TAG_PATTERN, "");
}

function stageLocator(page: Page, id: string) {
	return page.locator(`[data-stage-id="${id}"]`);
}

// 進度條的 aria-valuenow 由 IntersectionObserver 在 hydration 後更新：
// 捲到最後一個 stage 並等到它變成 6，就代表頁面已 hydrate，之後點按鈕才不會落空
async function waitForTourHydrated(page: Page): Promise<void> {
	await stageLocator(page, "closing").scrollIntoViewIfNeeded();
	await expect(page.getByRole("progressbar", { name: en.tour.progressLabel })).toHaveAttribute(
		"aria-valuenow",
		String(STAGES.length),
		// gate 以多個 worker 同時打 dev server，首次編譯與 hydration 可能超過預設 5 秒
		{ timeout: 15_000 },
	);
}

// 收集 console error 與未捕捉的例外；任何一則都視為失敗（缺翻譯的 MISSING_MESSAGE 也在其中）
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

async function withContext(
	browser: Browser,
	options: Parameters<Browser["newContext"]>[0],
	run: (page: Page) => Promise<void>,
): Promise<void> {
	const context = await browser.newContext(options);
	try {
		await run(await context.newPage());
	} finally {
		await context.close();
	}
}

interface StageInspectionArgs {
	viewportWidth: number;
	tolerance: number;
	fault: string;
	pickleballCourt: string;
}

// 在瀏覽器內檢查一個 stage 的版面，回傳違規描述（空陣列代表通過），失敗時能直接看出是哪個元素。
// 量測用 getBoundingClientRect（已含旋轉）；印章與 ✕ 的相對位置用 getBBox（印章群組的 local 座標），
// 因為旋轉後的螢幕外框是放大的軸對齊外框，不能拿來比 ✕ 的間距
function inspectStage(stage: Element, args: StageInspectionArgs): string[] {
	const { viewportWidth, tolerance, fault, pickleballCourt } = args;
	const violations: string[] = [];
	const label = (element: Element) => `<${element.tagName.toLowerCase()}>「${(element.textContent ?? "").trim().slice(0, 40)}」`;
	const stageId = stage.getAttribute("data-stage-id");

	const inViewport = (element: Element) => {
		const box = element.getBoundingClientRect();
		return box.left >= -tolerance && box.right <= viewportWidth + tolerance;
	};

	for (const element of Array.from(stage.querySelectorAll("h2, p, button, a"))) {
		if (!inViewport(element)) violations.push(`${label(element)} 左右緣超出視窗`);
	}

	// 材質卡片的文字（h2 之後的 grid → 卡片 → 名稱與說明兩個 div）
	if (stageId === "materials-spectrum") {
		for (const element of Array.from(stage.querySelectorAll("h2 + div > div > div"))) {
			if (!inViewport(element)) violations.push(`卡片文字 ${label(element)} 左右緣超出視窗`);
			if (element.scrollWidth > element.clientWidth) {
				violations.push(`卡片文字 ${label(element)} scrollWidth ${element.scrollWidth} > clientWidth ${element.clientWidth}`);
			}
		}
	}

	for (const svg of Array.from(stage.querySelectorAll("svg"))) {
		const frame = svg.getBoundingClientRect();
		for (const textElement of Array.from(svg.querySelectorAll("text"))) {
			const box = textElement.getBoundingClientRect();
			if (
				box.left < frame.left - tolerance ||
				box.right > frame.right + tolerance ||
				box.top < frame.top - tolerance ||
				box.bottom > frame.bottom + tolerance
			) {
				violations.push(`圖中文字 ${label(textElement)} 超出 svg 外框`);
			}
		}
	}

	// 球場對比圖：匹克球場名稱要在匹克球場的 <rect> 內（該 svg 只有這一個 rect）
	if (stageId === "court-size") {
		const nameText = (Array.from(stage.querySelectorAll("svg text")) as SVGTextElement[]).find(
			(element) => (element.textContent ?? "").trim() === pickleballCourt,
		);
		const courtRect = nameText?.ownerSVGElement?.querySelector("rect");
		if (!nameText || !courtRect) {
			violations.push("找不到匹克球場名稱或其 rect");
		} else {
			const text = nameText.getBoundingClientRect();
			const frame = courtRect.getBoundingClientRect();
			if (
				text.left < frame.left - tolerance ||
				text.right > frame.right + tolerance ||
				text.top < frame.top - tolerance ||
				text.bottom > frame.bottom + tolerance
			) {
				violations.push("匹克球場名稱超出匹克球場 rect");
			}
		}
	}

	if (stageId === "kitchen-violation") {
		// 印章：<g> 內直接包含一個 rect、兩條 ✕ 的 line 與印章文字（KitchenViolationStage 的印章群組）
		const stampText = Array.from(stage.querySelectorAll("svg text")).find(
			(element) => (element.textContent ?? "").trim() === fault,
		) as SVGTextElement | undefined;
		const stampGroup = stampText?.parentElement;
		const stampRect = stampGroup?.querySelector(":scope > rect") as SVGRectElement | null | undefined;
		const crossLines = stampGroup
			? (Array.from(stampGroup.querySelectorAll(":scope > line")) as SVGLineElement[])
			: [];
		if (!stampText || !stampRect || crossLines.length !== 2) {
			violations.push("找不到犯規印章的文字、rect 或兩條 ✕ 線段");
		} else {
			const text = stampText.getBoundingClientRect();
			const frame = stampRect.getBoundingClientRect();
			if (
				text.left < frame.left - tolerance ||
				text.right > frame.right + tolerance ||
				text.top < frame.top - tolerance ||
				text.bottom > frame.bottom + tolerance
			) {
				violations.push("犯規印章文字超出印章 rect（螢幕外框）");
			}

			const textBox = stampText.getBBox();
			const x = stampRect.x.baseVal.value;
			const y = stampRect.y.baseVal.value;
			const width = stampRect.width.baseVal.value;
			const height = stampRect.height.baseVal.value;
			if (
				textBox.x < x - tolerance ||
				textBox.x + textBox.width > x + width + tolerance ||
				textBox.y < y - tolerance ||
				textBox.y + textBox.height > y + height + tolerance
			) {
				violations.push("犯規印章文字超出印章 rect（local 座標）");
			}

			// ✕ 的右緣 = 線段最大 x 加上 round cap 的半徑（描邊寬的一半）
			const crossRight = Math.max(
				...crossLines.map(
					(line) =>
						Math.max(line.x1.baseVal.value, line.x2.baseVal.value) +
						parseFloat(getComputedStyle(line).strokeWidth) / 2,
				),
			);
			if (textBox.x < crossRight) {
				violations.push(`犯規印章文字左緣 ${textBox.x} 壓到 ✕（右緣 ${crossRight}）`);
			}
		}

		// 此 stage 的圖中文字（有效不透明度大於 0 者）兩兩外框不可重疊
		const effectiveOpacity = (element: Element) => {
			let opacity = 1;
			for (let node: Element | null = element; node; node = node.parentElement) {
				opacity *= parseFloat(getComputedStyle(node).opacity);
				if (node.tagName.toLowerCase() === "svg") break;
			}
			return opacity;
		};
		const visibleTexts = Array.from(stage.querySelectorAll("svg text")).filter(
			(element) => effectiveOpacity(element) > 0,
		);
		for (let first = 0; first < visibleTexts.length; first += 1) {
			for (let second = first + 1; second < visibleTexts.length; second += 1) {
				const a = visibleTexts[first].getBoundingClientRect();
				const b = visibleTexts[second].getBoundingClientRect();
				const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
				const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
				if (overlapX > 0.5 && overlapY > 0.5) {
					violations.push(`圖中文字重疊：${label(visibleTexts[first])} 與 ${label(visibleTexts[second])}`);
				}
			}
		}
	}

	return violations;
}

// 標題元素是整欄寬，要用 Range 量實際文字的位置；進度條固定在視窗左側
function findRailOverlaps(stage: Element): string[] {
	stage.closest("main")!.scrollTo({ top: (stage as HTMLElement).offsetTop, behavior: "instant" });
	const rail = document.querySelector('[role="progressbar"]')!.getBoundingClientRect();
	return Array.from(stage.querySelectorAll("h2, ol")).flatMap((element) => {
		const range = document.createRange();
		range.selectNodeContents(element);
		return Array.from(range.getClientRects())
			.filter(
				(box) =>
					box.left < rail.right && box.right > rail.left && box.top < rail.bottom && box.bottom > rail.top,
			)
			.map((box) => `${element.textContent} [${Math.round(box.left)}, ${Math.round(box.top)}]`);
	});
}

// 段落外框是整欄寬，要用 Range 量每一行文字實際的左右緣
function readTextLineEdges(element: Element): { left: number; right: number }[] {
	const range = document.createRange();
	range.selectNodeContents(element);
	return Array.from(range.getClientRects())
		.filter((box) => box.width > 0)
		.map(({ left, right }) => ({ left, right }));
}

test("英文互動體驗的六個 stage 區域名稱與標題為英文", async ({ browser }) => {
	await withContext(browser, { reducedMotion: "reduce" }, async (page) => {
		await page.goto("/en/tour");
		await expect(page.locator("[data-stage-id]")).toHaveCount(STAGES.length);

		for (const [index, stage] of STAGES.entries()) {
			const label = en.tour[stage.labelKey];
			const region = stageLocator(page, stage.id);
			await expect(page.locator("[data-stage-id]").nth(index)).toHaveAttribute("data-stage-id", stage.id);

			await region.scrollIntoViewIfNeeded();
			await expect(region).toBeVisible();
			await expect(region).toHaveAttribute("aria-label", label);
			// <section aria-label> 在 Playwright 對應 role=region
			await expect(page.getByRole("region", { name: label, exact: true })).toBeVisible();
			await expect(region.locator("h2")).toHaveText(stripTags(en.tour[stage.titleKey]));
		}
	});
});

test("英文互動體驗可見文字不含中日韓字元且沒有缺漏翻譯", async ({ browser }) => {
	await withContext(browser, { reducedMotion: "reduce" }, async (page) => {
		const errors = collectBrowserErrors(page);
		await page.goto("/en/tour");
		await waitForTourHydrated(page);

		for (const stage of STAGES) {
			await stageLocator(page, stage.id).scrollIntoViewIfNeeded();
		}

		const { text, ariaLabels } = await readContentText(page);
		expect(text.length, "內容文字不應是空的（避免空轉）").toBeGreaterThan(200);
		expect(findCjkSnippets([text, ...ariaLabels]), "內容與 aria-label 不應含中日韓字元").toEqual([]);
		// 提供的範圍傳錯時，stage 會顯示 tour. 開頭的 key 路徑
		expect(text).not.toMatch(KEY_PATH_FALLBACK_PATTERN);
		expect(errors, "console 不應有任何錯誤或未捕捉的例外").toEqual([]);
	});
});

test("英文首頁 CTA 進入 /en/tour，跳過與返回按鈕回到英文首頁", async ({ browser }) => {
	await withContext(browser, { reducedMotion: "reduce" }, async (page) => {
		await page.goto("/en");
		await expect(page.locator("html")).toHaveAttribute("lang", "en");
		await page.getByRole("link", { name: en.home.tourCta }).click();
		await expect(page).toHaveURL(/\/en\/tour$/);
		await expect(page.locator("html")).toHaveAttribute("lang", "en");

		// 跳過按鈕的 onClick 要 hydration 後才有效
		await waitForTourHydrated(page);
		await page.getByRole("button", { name: en.tour.skip }).click();
		await expect(page).toHaveURL(/\/en\/?#court$/);
		await expect(page.locator("html")).toHaveAttribute("lang", "en");

		await page.goto("/en/tour");
		await waitForTourHydrated(page);
		await page.getByRole("button", { name: en.tour.backToGuide }).click();
		await expect(page).toHaveURL(/\/en\/?$/);
		await expect(page.locator("html")).toHaveAttribute("lang", "en");
	});
});

test("關閉 JavaScript 時英文互動體驗的伺服器輸出為英文，且 HTML 不含指南散文", async ({ browser, request }) => {
	// 取第一個標籤之前的片段：標籤會把純文字切開，整段純文字不會原樣出現在 HTML 裡
	const enSnippet = en.guide.court.p1.split("<")[0].slice(0, 40);
	const zhSnippet = zhTw.guide.court.p1.split("<")[0].slice(0, 40);

	await withContext(browser, { javaScriptEnabled: false }, async (page) => {
		await page.goto("/en/tour");

		const regions = page.locator("[data-stage-id]");
		await expect(regions).toHaveCount(STAGES.length);
		for (const [index, stage] of STAGES.entries()) {
			await expect(regions.nth(index)).toHaveAttribute("aria-label", en.tour[stage.labelKey]);
		}

		const bodyText = await page.locator("body").innerText();
		expect(bodyText).not.toMatch(KEY_PATH_FALLBACK_PATTERN);

		expect(await page.content(), "/en/tour 的 HTML 不應含指南散文").not.toContain(enSnippet);
	});

	// 先確認首頁確實含有這段散文，否則下面的「不含」可能只是片段取錯
	expect(await (await request.get("/en")).text(), "/en 含英文指南散文").toContain(enSnippet);
	expect(await (await request.get("/")).text(), "/ 含中文指南散文").toContain(zhSnippet);
	expect(await (await request.get("/tour")).text(), "/tour 的 HTML 不應含中文指南散文").not.toContain(zhSnippet);
});

test("375px 寬時英文互動體驗的 stage 內容與圖中文字不超出範圍", async ({ browser }) => {
	await withContext(browser, { reducedMotion: "reduce", viewport: MOBILE_VIEWPORT }, async (page) => {
		await page.goto("/en/tour");
		await page.evaluate(() => document.fonts.ready);
		await waitForTourHydrated(page);

		const inspectionArgs: StageInspectionArgs = {
			viewportWidth: MOBILE_VIEWPORT.width,
			tolerance: TOLERANCE_PX,
			fault: en.tour.fault,
			pickleballCourt: en.tour.pickleballCourt,
		};

		for (const stage of STAGES) {
			const region = stageLocator(page, stage.id);
			await region.scrollIntoViewIfNeeded();
			await expect(region).toBeVisible();

			const overflow = await page.evaluate(() => {
				const main = document.querySelector("main");
				return {
					pageScrollWidth: document.documentElement.scrollWidth,
					pageClientWidth: document.documentElement.clientWidth,
					mainScrollWidth: main?.scrollWidth ?? 0,
					mainClientWidth: main?.clientWidth ?? 0,
				};
			});
			expect(overflow.pageScrollWidth, `${stage.id}：頁面不應水平捲動`).toBeLessThanOrEqual(overflow.pageClientWidth);
			expect(overflow.mainScrollWidth, `${stage.id}：main 不應水平捲動`).toBeLessThanOrEqual(overflow.mainClientWidth);

			const violations = await region.evaluate(inspectStage, inspectionArgs);
			expect(violations, `${stage.id} 的版面違規`).toEqual([]);
		}

		// 跳過按鈕固定在視窗右下角，不屬於任何 stage，另外確認它在視窗內
		const skipBox = await page.getByRole("button", { name: en.tour.skip }).boundingBox();
		expect(skipBox, "跳過按鈕應有外框").not.toBeNull();
		expect(skipBox!.x).toBeGreaterThanOrEqual(-TOLERANCE_PX);
		expect(skipBox!.x + skipBox!.width).toBeLessThanOrEqual(MOBILE_VIEWPORT.width + TOLERANCE_PX);

		for (const width of RAIL_CHECK_WIDTHS) {
			await page.setViewportSize({ width, height: MOBILE_VIEWPORT.height });
			for (const stage of STAGES) {
				await expect
					.poll(() => stageLocator(page, stage.id).evaluate(findRailOverlaps), {
						message: `${width}px 寬時 ${stage.id} 的文字不應壓到進度條`,
					})
					.toEqual([]);
			}
		}
	});
});

test("手機直向時廚房段落的說明文字離螢幕兩側至少 16px", async ({ browser }) => {
	await withContext(browser, { reducedMotion: "reduce", viewport: MOBILE_VIEWPORT }, async (page) => {
		const caption = stageLocator(page, "kitchen-violation").locator("p");
		const violations: string[] = [];
		for (const path of ["/tour", "/en/tour"]) {
			await page.goto(path);
			await page.evaluate(() => document.fonts.ready);
			for (const width of RAIL_CHECK_WIDTHS) {
				await page.setViewportSize({ width, height: MOBILE_VIEWPORT.height });
				const lines = await caption.evaluate(readTextLineEdges);
				expect(lines.length, `${path} ${width}px 應量到每一行文字`).toBeGreaterThanOrEqual(2);
				for (const { left, right } of lines) {
					const gap = Math.min(left, width - right);
					if (gap < MIN_TEXT_GAP_PX) violations.push(`${path} ${width}px 寬：只離螢幕邊緣 ${gap.toFixed(1)}px`);
				}
			}
		}
		expect([...new Set(violations)]).toEqual([]);
	});
});

test("320px 寬時英文互動體驗不裁切且不與跳過按鈕重疊", async ({ browser }) => {
	await withContext(browser, { reducedMotion: "reduce", viewport: NARROW_VIEWPORT }, async (page) => {
		await page.goto("/en/tour");
		await expectTourFitsNarrowViewport(page, {
			skipName: en.tour.skip,
			backToGuideName: en.tour.backToGuide,
		});
	});
});

test("手機橫放時英文互動體驗不裁切且不與跳過按鈕重疊", async ({ browser }) => {
	for (const viewport of LANDSCAPE_VIEWPORTS) {
		await withContext(browser, { reducedMotion: "reduce", viewport }, async (page) => {
			await page.goto("/en/tour");
			await expectTourFitsNarrowViewport(
				page,
				{ skipName: en.tour.skip, backToGuideName: en.tour.backToGuide },
				viewport,
			);
		});
	}
});

test("直放高度較矮時英文互動體驗不裁切且不與跳過按鈕重疊", async ({ browser }) => {
	for (const viewport of SHORT_PORTRAIT_VIEWPORTS) {
		await withContext(browser, { reducedMotion: "reduce", viewport }, async (page) => {
			await page.goto("/en/tour");
			await expectTourFitsNarrowViewport(
				page,
				{ skipName: en.tour.skip, backToGuideName: en.tour.backToGuide },
				viewport,
			);
		});
	}
});
