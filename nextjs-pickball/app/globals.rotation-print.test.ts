// 只驗樣式表的規則；是否真的只印出展開的表由 tests/e2e/i18n/rotation.spec.ts 檢查。
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cssBlock } from "@/tests/helpers/compile-globals";

describe("雙打輪轉表的列印樣式", () => {
	it("輪轉表列印時只留下展開的表並顯示手寫格線", () => {
		// 註解也提到 @media print，先移除才找得到真正的區塊
		const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
		const printCss = cssBlock(css, "@media print");

		expect(cssBlock(css.slice(0, css.indexOf("@media print")), '[data-print="rotation-names"]')).toContain("display: none;");
		expect(cssBlock(printCss, '[data-print="rotation-names"]')).toContain("display: grid;");
		const hidden = [
			'body:has([data-print="rotation"]) > header',
			'[data-print="rotation-section"]:not(:has(details[open]))',
			'[data-print="rotation-section"] details:not([open])',
		].join(", ");
		expect(cssBlock(printCss, hidden)).toContain("display: none !important;");
		expect(cssBlock(printCss, '[data-print="rotation-rounds"] > li')).toContain("break-inside: avoid;");
	});
});
