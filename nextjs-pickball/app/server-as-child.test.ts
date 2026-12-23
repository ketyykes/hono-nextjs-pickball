// server 端的站內 Link 被 asChild 的 Slot 包住時，hydration 偶爾會拋錯，整頁落到錯誤頁。
// 偶發的錯誤靠跑測試抓不穩，所以直接禁止這種寫法。原因見 components/layout/NotFoundActions.tsx。
import { readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { describe, expect, it } from "vitest";

/** 去掉註解，避免說明文字提到 asChild 時誤報；網址的 // 不算註解 */
function stripComments(source: string): string {
	return source.replace(/\/\*[\s\S]*?\*\/|(?<!:)\/\/.*$/gm, "");
}

describe("server 元件的寫法", () => {
	it("使用 asChild 的檔案都宣告為 client 元件", () => {
		const files = ["app", "components"].flatMap((root) =>
			readdirSync(join(process.cwd(), root), { recursive: true, encoding: "utf-8" })
				.filter((file) => file.endsWith(".tsx") && !file.endsWith(".test.tsx"))
				.map((file) => ({
					file: `${root}/${file.split(sep).join("/")}`,
					source: stripComments(readFileSync(join(process.cwd(), root, file), "utf-8")),
				})),
		);
		const usingAsChild = files.filter(({ source }) => /\basChild\b/.test(source));

		// 掃描範圍出錯時會是空清單，下面的斷言就沒有意義
		expect(usingAsChild.length).toBeGreaterThanOrEqual(15);
		expect(usingAsChild.filter(({ source }) => !/^\s*["']use client["']/.test(source)).map(({ file }) => file)).toEqual([]);
	});
});
