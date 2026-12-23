import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

// 窄螢幕（320px）、較矮的直放與手機橫放下 /tour 六個 stage 的版面檢查，中英兩個語系的 E2E 共用。
// 以「含直接文字的元素」與最外層 <svg> 通掃，不依賴會翻譯的文字，也不需要在產品 DOM 加測試掛鉤。
// 不使用 waitForTimeout：捲動對齊一律以 expect.poll 等待。

export const NARROW_VIEWPORT = { width: 320, height: 568 } as const;
export const LANDSCAPE_VIEWPORTS = [
	{ width: 667, height: 375 },
	{ width: 844, height: 390 },
	// 以下兩種扣掉了瀏覽器工具列
	{ width: 640, height: 360 },
	{ width: 802, height: 293 },
	// 規格保證的下限
	{ width: 640, height: 290 },
] as const;
// 直放但瀏覽器工具列占去高度：iPhone SE 的 Safari，以及小螢幕版面的高度上限
export const SHORT_PORTRAIT_VIEWPORTS = [
	{ width: 375, height: 553 },
	{ width: 430, height: 660 },
	{ width: 375, height: 661 },
] as const;
// 子像素與描邊造成的誤差
const TOLERANCE_PX = 1;
// 圖會隨螢幕縮小，圖中文字縮放後的字級下限
const MIN_DIAGRAM_TEXT_PX = 10;

const STAGE_IDS = [
	"court-size",
	"player-growth",
	"two-bounce",
	"kitchen-violation",
	"materials-spectrum",
	"closing",
] as const;

interface Rect {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

interface NarrowStageArgs {
	viewportWidth: number;
	tolerance: number;
	minDiagramTextPx: number;
	skipRect: Rect;
}

// 在瀏覽器內檢查一個已捲到定位的 stage，回傳違規描述（空陣列代表通過）。
// 函式必須自成一體（不引用外部變數），才能直接交給 page.evaluate／locator.evaluate 序列化執行。
function inspectNarrowStage(stage: Element, args: NarrowStageArgs): string[] {
	const { viewportWidth, tolerance, minDiagramTextPx, skipRect } = args;
	const violations: string[] = [];
	const stageId = stage.getAttribute("data-stage-id");
	// stage 是 overflow-hidden 的裁切框，捲動對齊後等同 <main> 可視範圍
	const frame = stage.getBoundingClientRect();

	if (stage.scrollHeight > stage.clientHeight) {
		violations.push(`${stageId}：stage scrollHeight ${stage.scrollHeight} > clientHeight ${stage.clientHeight}`);
	}

	const describe = (element: Element) => {
		const text = (element.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 30);
		return `<${element.tagName.toLowerCase()}>「${text}」`;
	};
	const hasDirectText = (element: Element) =>
		Array.from(element.childNodes).some(
			(node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").trim() !== "",
		);

	const outermostSvgs = Array.from(stage.querySelectorAll("svg")).filter(
		(svg) => svg.parentElement?.closest("svg") == null,
	);
	const textElements = Array.from(stage.querySelectorAll("*")).filter(
		(element) => element.closest("svg") == null && hasDirectText(element),
	);

	for (const element of [...textElements, ...outermostSvgs]) {
		// display:none 的外框是 [0,0,0,0]，不排除會被誤判超出範圍
		if (!element.checkVisibility()) continue;
		const box = element.getBoundingClientRect();
		if (box.width === 0 || box.height === 0) continue;
		const rect = `[${Math.round(box.left)}, ${Math.round(box.top)}, ${Math.round(box.right)}, ${Math.round(box.bottom)}]`;

		if (box.left < -tolerance || box.right > viewportWidth + tolerance) {
			violations.push(`${stageId}：${describe(element)} ${rect} 左右緣超出 0～${viewportWidth}`);
		}
		if (box.top < frame.top - tolerance || box.bottom > frame.bottom + tolerance) {
			violations.push(`${stageId}：${describe(element)} ${rect} 上下緣超出 stage [${Math.round(frame.top)}, ${Math.round(frame.bottom)}]`);
		}
		const overlapX = Math.min(box.right, skipRect.right) - Math.max(box.left, skipRect.left);
		const overlapY = Math.min(box.bottom, skipRect.bottom) - Math.max(box.top, skipRect.top);
		if (overlapX > tolerance && overlapY > tolerance) {
			violations.push(`${stageId}：${describe(element)} ${rect} 與跳過按鈕重疊`);
		}
	}

	let diagramTextCount = 0;
	for (const svg of outermostSvgs) {
		if (!svg.checkVisibility()) continue;
		const svgBox = svg.getBoundingClientRect();
		const texts = Array.from(svg.querySelectorAll("text"), (text) => ({ text, box: text.getBoundingClientRect() }));
		diagramTextCount += texts.length;
		for (const [index, { text, box }] of texts.entries()) {
			// 印章等有旋轉的文字，以矩陣的長度取縮放倍率
			const matrix = text.getScreenCTM()!;
			const size = Number.parseFloat(getComputedStyle(text).fontSize) * Math.hypot(matrix.a, matrix.b);
			if (!(size >= minDiagramTextPx)) {
				violations.push(`${stageId}：圖中文字 ${describe(text)} 只有 ${size.toFixed(1)}px`);
			}
			if (
				box.left < svgBox.left - tolerance ||
				box.right > svgBox.right + tolerance ||
				box.top < svgBox.top - tolerance ||
				box.bottom > svgBox.bottom + tolerance
			) {
				violations.push(`${stageId}：圖中文字 ${describe(text)} 超出圖外`);
			}
			for (const other of texts.slice(index + 1)) {
				const overlapX = Math.min(box.right, other.box.right) - Math.max(box.left, other.box.left);
				const overlapY = Math.min(box.bottom, other.box.bottom) - Math.max(box.top, other.box.top);
				if (overlapX > tolerance && overlapY > tolerance) {
					violations.push(`${stageId}：圖中文字 ${describe(text)} 與 ${describe(other.text)} 重疊`);
				}
			}
		}
	}
	// 前四個 stage 的圖都有文字；量不到就代表檢查失效
	const hasDiagramText = stageId !== "materials-spectrum" && stageId !== "closing";
	if (hasDiagramText && diagramTextCount === 0) violations.push(`${stageId}：沒有量到圖中文字`);

	return violations;
}

interface NarrowLayoutNames {
	skipName: string;
	backToGuideName: string;
}

// 呼叫前頁面須已 goto 目標網址且視窗為 viewport；本函式負責等字型與 hydration
export async function expectTourFitsNarrowViewport(
	page: Page,
	names: NarrowLayoutNames,
	viewport: { width: number; height: number } = NARROW_VIEWPORT,
): Promise<void> {
	await page.evaluate(() => document.fonts.ready);

	// 進度條的 aria-valuenow 由 IntersectionObserver 在 hydration 後更新，到最後一個 stage 才等於 stage 數
	await page.locator('[data-stage-id="closing"]').scrollIntoViewIfNeeded();
	await expect(page.locator('[role="progressbar"]')).toHaveAttribute("aria-valuenow", String(STAGE_IDS.length), {
		timeout: 15_000,
	});

	const skipBox = await page.getByRole("button", { name: names.skipName }).boundingBox();
	expect(skipBox, "跳過按鈕應有外框").not.toBeNull();
	const skipRect: Rect = {
		left: skipBox!.x,
		top: skipBox!.y,
		right: skipBox!.x + skipBox!.width,
		bottom: skipBox!.y + skipBox!.height,
	};

	for (const id of STAGE_IDS) {
		const stage = page.locator(`[data-stage-id="${id}"]`);
		// scroll-snap 在各引擎可能差幾 px，所以以 instant 捲到 stage 上緣並等對齊後才量
		await page.evaluate((stageId) => {
			const main = document.querySelector("main")!;
			const target = main.querySelector<HTMLElement>(`[data-stage-id="${stageId}"]`)!;
			main.scrollTo({ top: target.offsetTop, behavior: "instant" });
		}, id);
		await expect
			.poll(
				() =>
					page.evaluate((stageId) => {
						const main = document.querySelector("main")!;
						const target = main.querySelector(`[data-stage-id="${stageId}"]`)!;
						return Math.abs(target.getBoundingClientRect().top - main.getBoundingClientRect().top);
					}, id),
				{ message: `${id}：stage 上緣應與 main 上緣對齊` },
			)
			.toBeLessThanOrEqual(TOLERANCE_PX);

		const overflow = await page.evaluate(() => {
			const main = document.querySelector("main")!;
			return {
				pageScrollWidth: document.documentElement.scrollWidth,
				pageClientWidth: document.documentElement.clientWidth,
				mainScrollWidth: main.scrollWidth,
				mainClientWidth: main.clientWidth,
			};
		});
		expect(overflow.pageScrollWidth, `${id}：頁面不應水平捲動`).toBeLessThanOrEqual(overflow.pageClientWidth);
		expect(overflow.mainScrollWidth, `${id}：main 不應水平捲動`).toBeLessThanOrEqual(overflow.mainClientWidth);

		const violations = await stage.evaluate(inspectNarrowStage, {
			viewportWidth: viewport.width,
			tolerance: TOLERANCE_PX,
			minDiagramTextPx: MIN_DIAGRAM_TEXT_PX,
			skipRect,
		});
		expect(violations, `${id} 的版面違規`).toEqual([]);
	}

	// 最後一個 stage 已在定位：「回到完整指南」要完整落在 <main> 可視範圍內
	const backBox = await page.getByRole("button", { name: names.backToGuideName }).boundingBox();
	const mainBox = await page.locator("main").boundingBox();
	expect(backBox, "回到完整指南按鈕應有外框").not.toBeNull();
	expect(mainBox, "main 應有外框").not.toBeNull();
	expect(backBox!.y, "回到完整指南上緣").toBeGreaterThanOrEqual(mainBox!.y - TOLERANCE_PX);
	expect(backBox!.y + backBox!.height, "回到完整指南下緣").toBeLessThanOrEqual(mainBox!.y + mainBox!.height + TOLERANCE_PX);
	expect(backBox!.x, "回到完整指南左緣").toBeGreaterThanOrEqual(-TOLERANCE_PX);
	expect(backBox!.x + backBox!.width, "回到完整指南右緣").toBeLessThanOrEqual(viewport.width + TOLERANCE_PX);
}
