// 只驗樣式表的規則；是否真的印成一頁由 tests/e2e/i18n/tournament.spec.ts 檢查。
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cssBlock } from "@/tests/helpers/compile-globals";

describe("比賽賽程表的列印樣式", () => {
	it("賽程表列印時顯示手寫欄位並讓各輪並排", () => {
		// 註解也提到 @media print，先移除才找得到真正的區塊
		const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
		const printStart = css.indexOf("@media print");
		const screenCss = css.slice(0, printStart);
		const printCss = cssBlock(css, "@media print");

		for (const [mark, display] of [
			["tournament-standings", "table"],
			["tournament-score", "inline"],
		]) {
			expect(cssBlock(screenCss, `[data-print="${mark}"]`), mark).toContain("display: none;");
			expect(cssBlock(printCss, `[data-print="${mark}"]`), mark).toContain(`display: ${display};`);
		}
		const bracket = cssBlock(printCss, '[data-print="tournament-bracket"]');
		expect(bracket).toContain("display: grid;");
		expect(bracket).toContain("grid-auto-flow: column;");
		expect(cssBlock(printCss, '[data-print="tournament-bracket"] li')).toContain("break-inside: avoid;");
	});
});
