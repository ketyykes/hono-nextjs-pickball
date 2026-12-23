// server 端的站內 Link 被 asChild 的 Slot 包住時，hydration 偶爾會拋錯，整頁落到錯誤頁。
// 偶發的錯誤靠跑測試抓不穩，所以直接禁止這種寫法。原因見 components/layout/NotFoundActions.tsx。
import { readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { describe, expect, it } from "vitest";

const APP_DIR = join(process.cwd(), "app");

describe("server 元件的寫法", () => {
	it("server 元件的頁面檔不使用 asChild", () => {
		const serverFiles = readdirSync(APP_DIR, { recursive: true, encoding: "utf-8" })
			.filter((file) => file.endsWith(".tsx") && !file.endsWith(".test.tsx"))
			.map((file) => ({ file: file.split(sep).join("/"), source: readFileSync(join(APP_DIR, file), "utf-8") }))
			// 指示詞之前只允許註解
			.filter(({ source }) => !/^(?:\s|\/\/.*\n|\/\*[\s\S]*?\*\/)*["']use client["']/.test(source));

		// 掃描範圍出錯時會是空清單，下面的斷言就沒有意義
		expect(serverFiles.length).toBeGreaterThanOrEqual(15);
		expect(serverFiles.filter(({ source }) => source.includes("asChild")).map(({ file }) => file)).toEqual([]);
	});
});
