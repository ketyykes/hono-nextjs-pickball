import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import zh from "@/messages/zh-TW.json";
import { expectGuidePrintsWithoutScrolling } from "../helpers/guide-print";

// 列印媒體下的計算後樣式。實際分頁（標題是否落單）這裡驗不到，由合併前輸出的 PDF 逐頁確認。

const MARK_COUNTS = {
	"guide-ink": 8,
	"guide-block": 15,
	"guide-heading": 13,
	"guide-divider": 3,
	"guide-figure": 1,
	"guide-cards": 1,
} as const;

/** 符合選擇器的元素中，指定屬性的計算後數值（去除重複） */
async function computedValues(page: Page, selector: string, property: string): Promise<string[]> {
	return page.locator(selector).evaluateAll(
		(elements, name) => [...new Set(elements.map((element) => getComputedStyle(element).getPropertyValue(name)))],
		property,
	);
}

test("不捲動直接列印首頁時指南全部可見且不印導覽列", async ({ page }) => {
	await expectGuidePrintsWithoutScrolling(page, "/", zh);
});

test("列印首頁時深底改為白底深字且區塊不跨頁切斷", async ({ page }) => {
	await page.goto("/");
	const hero = page.locator("section:has(h1)");
	await expect(hero).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
	for (const [value, count] of Object.entries(MARK_COUNTS)) {
		await expect(page.locator(`[data-print="${value}"]`), value).toHaveCount(count);
	}
	const cards = page.locator('[data-print="guide-cards"]');
	await expect(cards).toHaveCSS("display", "grid");

	await page.emulateMedia({ media: "print" });

	const inkViolations = await page.locator('[data-print="guide-ink"]').evaluateAll((elements) => {
		const foreground = getComputedStyle(document.body).color;
		return elements
			.flatMap((element) => [element, ...element.querySelectorAll("*")])
			.map((element) => ({ element, style: getComputedStyle(element) }))
			.filter(
				({ style }) =>
					style.backgroundColor !== "rgba(0, 0, 0, 0)" ||
					style.backgroundImage !== "none" ||
					style.color !== foreground,
			)
			.map(({ element, style }) =>
				[element.outerHTML.slice(0, 80), style.backgroundColor, style.backgroundImage, style.color].join(" | "),
			);
	});
	expect(inkViolations).toEqual([]);
	const isHeroShorterThanViewport = await hero.evaluate(
		(element) => element.getBoundingClientRect().height < window.innerHeight,
	);
	expect(isHeroShorterThanViewport, "首屏高度應小於視窗高度").toBe(true);

	const unbreakable = [
		...["guide-ink", "guide-block", "guide-heading", "guide-divider", "guide-figure"].map(
			(value) => `[data-print="${value}"]`,
		),
		'[data-print="guide"] tr',
		'[data-print="guide"] li',
	];
	for (const selector of unbreakable) {
		// 沒有符合的元素時會是空陣列，斷言因此不會空洞通過
		expect(await computedValues(page, selector, "break-inside"), selector).toEqual(["avoid"]);
	}
	for (const value of ["guide-heading", "guide-divider"]) {
		expect(await computedValues(page, `[data-print="${value}"]`, "break-after"), value).toEqual(["avoid"]);
	}
	expect(await computedValues(page, '[data-print="guide-figure"]', "print-color-adjust")).toEqual(["exact"]);
	await expect(cards).toHaveCSS("display", "flex");
	await expect(cards).toHaveCSS("flex-wrap", "wrap");
});
