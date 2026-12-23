// 只驗樣式表的規則；是否真的印成一頁由 tests/e2e/i18n/cheatsheet.spec.ts 以 PDF 計算。
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cssBlock } from "@/tests/helpers/compile-globals";

describe("規則速查表的列印樣式", () => {
	it("速查表列印時固定兩欄、顯示網址與 QR code 並隱藏導覽列", () => {
		// 註解也提到 @media print，先移除才找得到真正的區塊
		const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
		const printCss = cssBlock(css, "@media print");

		// 平時不顯示的規則在列印區塊之前，列印時才會被後面的規則蓋過
		expect(cssBlock(css.slice(0, css.indexOf("@media print")), '[data-print="cheatsheet-source"]')).toContain("display: none;");
		expect(cssBlock(printCss, '[data-print="cheatsheet-source"]')).toContain("display: block;");
		expect(cssBlock(printCss, '[data-print="cheatsheet-columns"]')).toContain("columns: 2;");
		expect(cssBlock(printCss, 'body:has([data-print="cheatsheet"]) > header')).toContain("display: none !important;");
	});
});
