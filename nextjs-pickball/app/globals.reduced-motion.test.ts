// app/globals.reduced-motion.test.ts
//
// happy-dom 不計算 media query，這裡檢查 app/globals.css 的原始文字；
// 瀏覽器中的實際效果由 E2E 驗收。
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const GLOBALS_CSS_PATH = join(process.cwd(), "app", "globals.css");

// 先移除註解，避免比對到說明文字
function readGlobalsCss(): string {
	return readFileSync(GLOBALS_CSS_PATH, "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
}

// 取出 header 之後第一組成對大括號的內容；找不到就拋錯，避免靜默通過
function readBlock(source: string, header: string): string {
	const headerIndex = source.indexOf(header);
	if (headerIndex === -1) throw new Error(`找不到 ${header}`);
	const start = source.indexOf("{", headerIndex);
	let depth = 0;
	for (let index = start; index < source.length; index += 1) {
		if (source[index] === "{") depth += 1;
		if (source[index] === "}") depth -= 1;
		if (depth === 0) return source.slice(start + 1, index);
	}
	throw new Error(`${header} 的大括號不成對`);
}

function readReducedMotionBlock(): string {
	return readBlock(readGlobalsCss(), "@media (prefers-reduced-motion: reduce)");
}

describe("app/globals.css 的減少動態降級", () => {
	it("減少動態時浮球與向下箭頭停止動畫", () => {
		const block = readReducedMotionBlock();

		expect(block).toMatch(
			/\.animate-float-ball,\s*\.animate-bounce-down\s*\{[^}]*\banimation:\s*none;/,
		);
	});

	it("減少動態時計分板提示只淡入淡出並保留置中", () => {
		const toast = readBlock(readReducedMotionBlock(), ".animate-rally-feedback");
		expect(toast).toMatch(/animation-name:\s*rallyFeedbackFade;/);
		expect(toast).toMatch(/transform:\s*translate\(-50%,\s*0\);/);

		const keyframes = readBlock(readGlobalsCss(), "@keyframes rallyFeedbackFade");
		expect(keyframes).toContain("opacity");
		expect(keyframes).not.toContain("transform");
		expect(keyframes).not.toContain("translate");
	});

	it("未啟用減少動態時三個動畫維持原設定", () => {
		const utilities = readBlock(readGlobalsCss(), "@layer utilities");

		expect(utilities).toContain("floatBall 4s ease-in-out infinite");
		expect(utilities).toContain("bounceDown 2s ease-in-out infinite");
		expect(utilities).toContain("rallyFeedback 1.6s ease-out forwards");
	});
});
