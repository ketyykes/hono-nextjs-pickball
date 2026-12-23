import { describe, expect, it } from "vitest";
import { compileGlobals, cssBlock } from "@/tests/helpers/compile-globals";

describe("矮視窗樣式", () => {
	it("矮視窗樣式只在橫放的矮視窗生效，並蓋過寬度斷點", async () => {
		const css = await compileGlobals(["max-md:h-[200px]", "short:h-[170px]"]);

		const shortSelector = ".short\\:h-\\[170px\\]";
		expect(cssBlock(css, shortSelector)).toContain("@media (min-width: 480px) and (max-height: 480px)");
		// 手機橫放同時符合兩者，同樣的權重由後面的規則決定
		const widthIndex = css.indexOf(".max-md\\:h-\\[200px\\]");
		expect(widthIndex).toBeGreaterThan(-1);
		expect(css.indexOf(shortSelector)).toBeGreaterThan(widthIndex);
	});

	it("小螢幕樣式在窄螢幕與較矮的直放手機生效，並蓋過寬度斷點", async () => {
		const css = await compileGlobals(["max-md:gap-4", "compact:gap-2"]);

		const compactSelector = ".compact\\:gap-2";
		expect(cssBlock(css, compactSelector)).toContain(
			"@media (width < 375px), ((width < 480px) and (height <= 640px))",
		);
		const widthIndex = css.indexOf(".max-md\\:gap-4");
		expect(widthIndex).toBeGreaterThan(-1);
		expect(css.indexOf(compactSelector)).toBeGreaterThan(widthIndex);
	});
});
