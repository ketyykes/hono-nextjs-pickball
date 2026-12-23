// CSS 無法匯入元件的標記值，happy-dom 也不計算 media query，所以讀 app/globals.css 的原始文字，
// 與首頁實際渲染出的 data-print 比對：任一邊改名而另一邊沒跟著改就會轉紅。
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import HomePage from "./[locale]/page";

interface PrintCss {
	/** 選擇器 → 合併後的宣告（屬性名 → 值） */
	readonly rules: ReadonlyMap<string, ReadonlyMap<string, string>>;
	/** 移除註解與列印區塊後的其餘內容 */
	readonly rest: string;
}

function readPrintCss(): PrintCss {
	const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
	const start = css.indexOf("@media print");
	if (start === -1) throw new Error("找不到 @media print 區塊");
	const open = css.indexOf("{", start);
	let depth = 0;
	let end = -1;
	for (let index = open; index < css.length; index++) {
		if (css[index] === "{") depth += 1;
		if (css[index] === "}") depth -= 1;
		if (depth === 0) {
			end = index;
			break;
		}
	}
	if (open === -1 || end === -1) throw new Error("@media print 區塊的大括號不成對");

	const rules = new Map<string, Map<string, string>>();
	for (const [, selectors, body] of css.slice(open + 1, end).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
		for (const selector of selectors.split(",").map((item) => item.trim().replace(/\s+/g, " "))) {
			const declarations = rules.get(selector) ?? new Map<string, string>();
			for (const declaration of body.split(";").map((item) => item.trim()).filter(Boolean)) {
				const colon = declaration.indexOf(":");
				declarations.set(declaration.slice(0, colon).trim(), declaration.slice(colon + 1).trim());
			}
			rules.set(selector, declarations);
		}
	}
	return { rules, rest: css.slice(0, start) + css.slice(end + 1) };
}

/** 斷言選擇器的宣告含有指定的屬性與值；找不到選擇器時直接失敗 */
function expectDeclarations(css: PrintCss, selector: string, expected: Record<string, string>): void {
	const declarations = css.rules.get(selector);
	if (declarations === undefined) throw new Error(`列印區塊沒有選擇器 ${selector}`);
	for (const [property, value] of Object.entries(expected)) {
		expect(declarations.get(property), `${selector} 的 ${property}`).toBe(value);
	}
}

function mark(value: string): string {
	return `[data-print="${value}"]`;
}

describe("首頁指南的列印規則", () => {
	it("指南段落與章節分隔列印時強制不透明且不位移", () => {
		const css = readPrintCss();
		for (const value of ["guide-section", "guide-divider"]) {
			// motion 寫的是行內樣式，少了 !important 會被蓋過
			expectDeclarations(css, mark(value), { opacity: "1 !important", transform: "none !important" });
		}
	});

	it("列印時隱藏全站導覽列的規則以首頁標記限定", () => {
		const css = readPrintCss();
		expectDeclarations(css, `body:has(${mark("guide")}) > header`, { display: "none !important" });
		// 導覽列與目錄列不印，為它們預留的高度也要歸零
		expectDeclarations(css, mark("guide"), { "--site-nav-h": "0px", "--toc-bar-h": "0px" });

		const headerSelectors = [...css.rules.keys()].filter((selector) => /(^|[\s>])header$/.test(selector));
		expect(headerSelectors.length).toBeGreaterThanOrEqual(2);
		for (const selector of headerSelectors) {
			expect(selector.startsWith("body:has("), selector).toBe(true);
		}
	});

	it("深底區塊列印時改為白底深字，球場圖保留底色", () => {
		const css = readPrintCss();
		const ink = mark("guide-ink");
		for (const selector of [ink, `${ink} *`]) {
			expectDeclarations(css, selector, {
				"border-color": "var(--border)",
				background: "transparent",
				color: "var(--foreground)",
				transition: "none",
			});
		}
		for (const selector of [ink, `${ink} > *`]) {
			expectDeclarations(css, selector, { "min-height": "0" });
		}
		expectDeclarations(css, mark("guide-figure"), {
			"print-color-adjust": "exact",
			"-webkit-print-color-adjust": "exact",
		});
	});

	it("球場圖列印時限制高度，不獨佔一頁", () => {
		const css = readPrintCss();
		const figure = mark("guide-figure");
		expectDeclarations(css, figure, { "margin-block": "1.5rem", "padding-block": "1.5rem" });
		expectDeclarations(css, `${figure} svg`, { "max-height": "150mm" });
	});

	it("標題、卡片、表格列與球場圖列印時不跨頁切斷", () => {
		const css = readPrintCss();
		const unbreakable = [
			...["guide-divider", "guide-heading", "guide-ink", "guide-block", "guide-figure"].map(mark),
			`${mark("guide")} tr`,
			`${mark("guide")} li`,
		];
		for (const selector of unbreakable) {
			expectDeclarations(css, selector, { "break-inside": "avoid" });
		}
		for (const value of ["guide-divider", "guide-heading"]) {
			expectDeclarations(css, mark(value), { "break-after": "avoid" });
		}
		expectDeclarations(css, mark("guide-cards"), { display: "flex", "flex-wrap": "wrap" });
		expectDeclarations(css, `${mark("guide-cards")} > *`, { flex: "1 1 16rem" });
	});

	it("首頁用到的列印標記與 globals.css 的列印規則一一對應", async () => {
		const { container } = render(await HomePage({ params: Promise.resolve({ locale: "zh-TW" }) }));
		const used = new Set(
			Array.from(container.querySelectorAll('[data-print^="guide"]')).map((element) =>
				element.getAttribute("data-print"),
			),
		);
		const styled = new Set(
			[...readPrintCss().rules.keys()].flatMap((selector) =>
				Array.from(selector.matchAll(/\[data-print="(guide[^"]*)"\]/g), (match) => match[1]),
			),
		);

		expect(used.size).toBe(8);
		expect([...styled].sort()).toEqual([...used].sort());
	});

	it("指南的列印規則只寫在列印區塊內", () => {
		expect(readPrintCss().rest).not.toContain('data-print="guide');
	});
});
