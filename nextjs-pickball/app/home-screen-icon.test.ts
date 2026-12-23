import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const PNG_SIGNATURE = "89504e470d0a1a0a";
/** PNG 檔頭的色彩類型：2 為 RGB，沒有透明度色版 */
const COLOR_TYPE_RGB = 2;

describe("主畫面圖示", () => {
	it("主畫面圖示為 180×180 且不透明", () => {
		const png = readFileSync(path.resolve(import.meta.dirname, "../public/apple-touch-icon.png"));
		expect(png.subarray(0, 8).toString("hex")).toBe(PNG_SIGNATURE);
		expect(png.readUInt32BE(16)).toBe(180);
		expect(png.readUInt32BE(20)).toBe(180);
		expect(png.readUInt8(25)).toBe(COLOR_TYPE_RGB);
	});
});
