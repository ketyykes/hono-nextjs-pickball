import { expect, test } from "@playwright/test";
import type { Browser, Locator, Page } from "@playwright/test";

import { tocItems } from "@/data/guide/tocItems";
import { contrastRatio } from "@/lib/matchmaker/colors";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { themeColor } from "@/tests/helpers/theme-colors";

// 全站外觀的瀏覽器驗收：樣式分層、media query 與版面的最終結果只有真實瀏覽器算得出來。
// 樣式表本身由 app/globals.appearance.test.ts 守住。

const MIN_FOCUS_CONTRAST = 3;
const CENTER_TOLERANCE_PX = 1;
// 位移由 motion 在 hydration 後才播放，dev server 首次編譯時可能超過預設 5 秒
const ENTRANCE_TIMEOUT_MS = 15_000;

const LIGHT_BACKGROUND = themeColor("white");
const DARK_BACKGROUND = themeColor("slate-900");

type ColorScheme = "light" | "dark";

/** 頁面上所有會畫出來的元素的標籤與文字色、底色、外框色。 */
async function readColors(page: Page): Promise<string[]> {
	return page.evaluate(() =>
		Array.from(document.body.querySelectorAll("*:not(nextjs-portal, script, style, template)")).map((element) => {
			const style = getComputedStyle(element);
			return [element.tagName, style.color, style.backgroundColor, style.borderTopColor].join(" ");
		}),
	);
}

/** 等登入狀態確認、畫面不再變動後才讀，否則兩個環境可能停在不同的載入階段。 */
async function readSettledColors(page: Page): Promise<string[]> {
	await expect(page.locator('[data-account-entry="loading"]')).toHaveCount(0);
	await page.addStyleTag({
		content: "*, *::before, *::after { animation: none !important; transition: none !important; }",
	});

	let colors = await readColors(page);
	await expect
		.poll(async () => {
			const previous = colors;
			colors = await readColors(page);
			return JSON.stringify(colors) === JSON.stringify(previous);
		})
		.toBe(true);
	expect(colors.length).toBeGreaterThan(30);
	return colors;
}

/** 開啟指定配色偏好的環境；視窗、語系等其餘選項由 Playwright 沿用所在 project 的設定。 */
async function openScheme(browser: Browser, colorScheme: ColorScheme): Promise<Page> {
	const context = await browser.newContext({ colorScheme });
	return context.newPage();
}

interface FocusStyle {
	outlineStyle: string;
	outlineWidth: number;
	/** 外框顏色；過場還沒結束時為 null。 */
	outlineColor: Rgba | null;
	/** 擴散 3px 的光環；沒有或過場還沒結束時為 null。 */
	ringColor: Rgba | null;
}

interface Rgba {
	hex: string;
	alpha: number;
}

async function readFocusStyle(target: Locator): Promise<FocusStyle> {
	return target.evaluate((element) => {
		// 瀏覽器可能以 oklch() 回報顏色，畫進 canvas 再讀回才能統一成 RGBA；
		// 底色先設透明，無法解析的顏色會因 alpha 為 0 而失敗
		function toRgba(color: string) {
			const canvas = document.createElement("canvas");
			canvas.width = 1;
			canvas.height = 1;
			const context = canvas.getContext("2d");
			if (!context) throw new Error("no 2d context");
			context.fillStyle = "rgba(0, 0, 0, 0)";
			context.fillStyle = color;
			context.fillRect(0, 0, 1, 1);
			const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
			const hex = `#${[red, green, blue].map((value) => value.toString(16).padStart(2, "0")).join("")}`;
			return { hex, alpha };
		}

		const style = getComputedStyle(element);
		const isAnimating = element.getAnimations().some((animation) => animation.playState === "running");
		const ring = /([a-z-]+\([^()]*\)|#[\da-f]+|[a-z]+) 0px 0px 0px 3px/i.exec(style.boxShadow);
		return {
			outlineStyle: style.outlineStyle,
			outlineWidth: Number.parseFloat(style.outlineWidth),
			outlineColor: isAnimating ? null : toRgba(style.outlineColor),
			ringColor: ring && !isAnimating ? toRgba(ring[1]) : null,
		};
	});
}

/**
 * 直接移動焦點，不按 Tab：WebKit 的 Tab 會略過連結、停在頁面下方的按鈕並把頁面捲離首屏，導覽列因此變成白底。
 * 沒有用滑鼠點過頁面時，程式移動的焦點也會套用 :focus-visible，以下的斷言會確認。
 */
async function focusVisibly(target: Locator): Promise<void> {
	await target.scrollIntoViewIfNeeded();
	await target.focus();
	await expect(target).toBeFocused();
	expect(await target.evaluate((element) => element.matches(":focus-visible"))).toBe(true);
}

function expectClear(color: Rgba, background: string): void {
	expect(color.alpha).toBe(255);
	expect(contrastRatio(color.hex, background)).toBeGreaterThanOrEqual(MIN_FOCUS_CONTRAST);
}

/** 沒有自訂焦點樣式的連結：2px 實線外框。 */
async function expectOutline(target: Locator, background: string): Promise<void> {
	await focusVisibly(target);
	// transition-colors 也包含 outline-color，要等過場播完才讀得到最後的顏色
	await expect.poll(async () => (await readFocusStyle(target)).outlineColor).not.toBeNull();
	const style = await readFocusStyle(target);
	expect(style.outlineStyle).toBe("solid");
	// 非整數像素比的裝置會把外框寬度貼齊實體像素，讀回值可能略小於 2
	expect(Math.abs(style.outlineWidth - 2)).toBeLessThan(0.5);
	if (style.outlineColor === null) throw new Error("outline color is still animating");
	expectClear(style.outlineColor, background);
}

/** 共用控制項：3px 光環，有過場，要等播完才讀得到最後的顏色。 */
async function expectRing(target: Locator, background: string): Promise<void> {
	await focusVisibly(target);
	let ring: Rgba | null = null;
	await expect
		.poll(async () => {
			ring = (await readFocusStyle(target)).ringColor;
			return ring;
		})
		.not.toBeNull();
	if (ring === null) throw new Error("no focus ring");
	expectClear(ring, background);
}

async function boxOf(locator: Locator) {
	const box = await locator.boundingBox();
	if (box === null) throw new Error("no bounding box");
	return box;
}

test.describe("全站外觀", () => {
	test("系統為深色模式時測驗、計分板與資料頁的顏色和淺色模式相同", async ({ browser }) => {
		// 兩個環境各開三頁，dev server 首次編譯時可能超過預設逾時
		test.slow();
		const light = await openScheme(browser, "light");
		const dark = await openScheme(browser, "dark");
		const pages = [light, dark];

		try {
			// 題目依日期決定，兩邊都開好再作答，避免跨日拿到不同題組
			for (const page of pages) {
				await page.goto("/quiz/daily");
				await expect(page.getByRole("heading", { level: 2 })).toBeVisible();
			}
			const isDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;
			expect(await light.evaluate(isDark)).toBe(false);
			expect(await dark.evaluate(isDark)).toBe(true);
			const [lightQuestion, darkQuestion] = await Promise.all(
				pages.map((page) => page.getByRole("heading", { level: 2 }).innerText()),
			);
			expect(darkQuestion).toBe(lightQuestion);

			for (const page of pages) {
				await page.locator("h2 + div").getByRole("button").first().click();
				await expect(page.getByText(zh.quiz.explanationLabel, { exact: true })).toBeVisible();
			}
			expect(await readSettledColors(dark)).toEqual(await readSettledColors(light));

			for (const page of pages) {
				await page.goto("/scoreboard");
				// 計分板沒有標題，以隊名確認面板已渲染
				await expect(page.getByText(zh.scoreboard.teams.us, { exact: true })).toBeVisible();
			}
			expect(await readSettledColors(dark)).toEqual(await readSettledColors(light));

			for (const page of pages) {
				await page.goto("/matchmaker/data");
				await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
			}
			expect(await readSettledColors(dark)).toEqual(await readSettledColors(light));
		} finally {
			await Promise.all(pages.map((page) => page.context().close()));
		}
	});

	test("鍵盤焦點框在淺色底與深色底都清楚可見", async ({ page }) => {
		const { links } = zh.navbar;

		await page.goto("/scoreboard");
		const scoringMode = page.getByRole("combobox", { name: zh.scoreboard.setup.scoringModeLabel });
		await expect(scoringMode).toBeEnabled();
		await expectOutline(
			page.locator("header").getByRole("link", { name: links.quiz, exact: true }),
			LIGHT_BACKGROUND,
		);
		await expectRing(scoringMode, LIGHT_BACKGROUND);
		await expectRing(
			page.getByRole("button", { name: zh.scoreboard.focus.enter, exact: true }),
			LIGHT_BACKGROUND,
		);

		// 導覽列與目錄列捲離首屏後會改為白底，要在捲動之前量
		await page.goto("/");
		await expectOutline(
			page.locator("header").getByRole("link", { name: links.quiz, exact: true }),
			DARK_BACKGROUND,
		);
		await expectOutline(
			page.locator("nav").getByRole("link", { name: tocItems[0].label, exact: true }),
			DARK_BACKGROUND,
		);
		await expectRing(page.getByRole("link", { name: zh.home.tourCta, exact: true }), DARK_BACKGROUND);
		await expectOutline(
			page.getByRole("link", { name: zh.guide.conclusion.quizLink, exact: true }),
			DARK_BACKGROUND,
		);

		await page.goto("/tour");
		await expectRing(page.getByRole("button", { name: zh.tour.skip, exact: true }), DARK_BACKGROUND);
	});

	test("首屏向下箭頭水平置中且不與按鈕重疊", async ({ page }) => {
		// 兩個語系各三種視窗，共載入首頁六次
		test.slow();
		const homes = [
			{ path: "/", cta: zh.home.tourCta },
			{ path: "/en", cta: en.home.tourCta },
		];
		const viewports = [
			{ width: 1280, height: 720 },
			{ width: 1280, height: 600 },
			{ width: 375, height: 667 },
		];

		for (const { path, cta } of homes) {
			for (const viewport of viewports) {
				const tag = `${path} ${viewport.width}x${viewport.height}`;
				await page.setViewportSize(viewport);
				await page.goto(path);

				const button = page.getByRole("link", { name: cta, exact: true });
				await expect(button, tag).toBeVisible();
				// CTA 是首屏最後進場的項目，它回到原位代表進場已播完
				await expect(page.getByRole("heading", { level: 1 }).locator("xpath=../*[last()]"), tag).toHaveCSS(
					"transform",
					"none",
					{ timeout: ENTRANCE_TIMEOUT_MS },
				);

				const hero = page.getByRole("heading", { level: 1 }).locator("xpath=ancestor::section[1]");
				const [heroBox, arrowBox, buttonBox] = await Promise.all([
					boxOf(hero),
					boxOf(hero.locator(".animate-bounce-down")),
					boxOf(button),
				]);
				const offset = arrowBox.x + arrowBox.width / 2 - (heroBox.x + heroBox.width / 2);
				expect(Math.abs(offset), tag).toBeLessThanOrEqual(CENTER_TOLERANCE_PX);
				expect(arrowBox.y, tag).toBeGreaterThan(buttonBox.y + buttonBox.height);
			}
		}
	});

	test("寬度小於 375px 時首屏不顯示浮球", async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 568 });
		await page.goto("/");
		const ball = page.locator(".animate-float-ball");
		await expect(ball).toHaveCount(1);
		await expect(ball).toBeHidden();

		await page.setViewportSize({ width: 375, height: 667 });
		await expect(ball).toBeVisible();
	});

	test("深色提示卡內的粗體與內文同色", async ({ page }) => {
		await page.goto("/");
		const emphasis = page.locator("#scoring [data-print='guide-ink'] strong");
		await expect(emphasis).toHaveCount(2);
		const colors = () =>
			emphasis.evaluateAll((elements) =>
				elements.map((element) => [getComputedStyle(element).color, getComputedStyle(element.closest("p") ?? element).color]),
			);
		for (const [strong, paragraph] of await colors()) expect(strong).toBe(paragraph);

		await page.emulateMedia({ media: "print" });
		for (const [strong, paragraph] of await colors()) expect(strong).toBe(paragraph);
	});

	test("手機寬度的首頁球場圖文字夠大且沒有被裁切", async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 760 });
		for (const [path, messages] of [
			["/", zh],
			["/en", en],
		] as const) {
			await page.goto(path);
			const diagram = page.getByRole("img", { name: messages.guide.court.diagramLabel, exact: true });
			await diagram.scrollIntoViewIfNeeded();
			await page.evaluate(() => document.fonts.ready);
			const { frame, scale, texts } = await diagram.evaluate((svg) => {
				const box = (element: Element) => {
					const { left, right, top, bottom } = element.getBoundingClientRect();
					return { left, right, top, bottom };
				};
				return {
					frame: box(svg),
					scale: svg.getBoundingClientRect().width / (svg as SVGSVGElement).viewBox.baseVal.width,
					texts: Array.from(svg.querySelectorAll("text"), (text) => ({
						name: text.textContent ?? "",
						size: Number.parseFloat(getComputedStyle(text).fontSize),
						...box(text),
					})),
				};
			});
			expect(texts).toHaveLength(12);
			for (const [index, text] of texts.entries()) {
				expect(text.size * scale, `${path} ${text.name} 的字級`).toBeGreaterThanOrEqual(11);
				expect(text.left, `${path} ${text.name} 左緣`).toBeGreaterThanOrEqual(frame.left);
				expect(text.right, `${path} ${text.name} 右緣`).toBeLessThanOrEqual(frame.right);
				expect(text.top, `${path} ${text.name} 上緣`).toBeGreaterThanOrEqual(frame.top);
				expect(text.bottom, `${path} ${text.name} 下緣`).toBeLessThanOrEqual(frame.bottom);
				for (const other of texts.slice(index + 1)) {
					const overlaps =
						text.left < other.right && other.left < text.right && text.top < other.bottom && other.top < text.bottom;
					expect(overlaps, `${path} ${text.name} 與 ${other.name} 重疊`).toBe(false);
				}
			}
		}
	});
});
