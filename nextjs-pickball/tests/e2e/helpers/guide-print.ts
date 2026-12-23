import { expect, type Locator, type Page } from "@playwright/test";
import { tocItems } from "@/data/guide/tocItems";
import type zhMessages from "@/messages/zh-TW.json";

/** 元素連同所有祖先的不透明度乘積，以及自身的 transform */
function readVisibility(element: Element): { opacity: number; transform: string } {
	let opacity = 1;
	for (let current: Element | null = element; current !== null; current = current.parentElement) {
		opacity *= Number(getComputedStyle(current).opacity);
	}
	return { opacity, transform: getComputedStyle(element).transform };
}

/** 開啟首頁後不捲動直接模擬列印，檢查指南可見、導覽與操作不印，再切回螢幕確認沒有殘留影響 */
export async function expectGuidePrintsWithoutScrolling(
	page: Page,
	path: "/" | "/en",
	messages: typeof zhMessages,
): Promise<void> {
	const { guide } = messages;
	await page.goto(path);

	// 元素是否存在要在切換媒體前確認：列印時 display: none 的元素以 role 會查到 0 個而空洞通過
	const header = page.locator("body > header");
	const tocNav = page.locator('nav:has(a[href="#court"])');
	const hero = page.locator("section:has(h1)");
	const tourLink = hero.locator('a[href$="/tour"]');
	const conclusion = page.locator("section", { has: page.locator("h2", { hasText: guide.conclusion.title }) });
	const nextStepLinks = conclusion.locator("a");
	await expect(header).toHaveCount(1);
	await expect(header).toBeVisible();
	await expect(tocNav).toHaveCount(1);
	await expect(tocNav).toBeVisible();
	await expect(tourLink).toHaveCount(1);
	await expect(nextStepLinks).toHaveCount(3);
	expect(tocItems).toHaveLength(13);
	const lastSection = page.locator("#levels");
	await expect(lastSection).toHaveCSS("opacity", "0");

	await page.emulateMedia({ media: "print" });

	const printed: [string, Locator][] = [
		...tocItems.map(({ id }): [string, Locator] => [`#${id}`, page.locator(`#${id}`)]),
		...[guide.part01Title, guide.part02Title, guide.part03Title].map((title): [string, Locator] => [
			title,
			page.getByRole("heading", { level: 2, name: title, exact: true }).locator(".."),
		]),
	];
	for (const [label, element] of printed) {
		await expect(element, label).toHaveCount(1);
		expect(await element.evaluate(readVisibility), label).toEqual({ opacity: 1, transform: "none" });
	}
	await expect(header).toBeHidden();
	await expect(tocNav).toBeHidden();
	await expect(tourLink).toBeHidden();
	for (const link of await nextStepLinks.all()) {
		await expect(link).toBeHidden();
	}
	expect(await page.evaluate(() => window.scrollY)).toBe(0);

	await page.emulateMedia({ media: "screen" });

	await expect(header).toBeVisible();
	await expect(tocNav).toBeVisible();
	await expect(lastSection).toHaveCSS("opacity", "0");
}
