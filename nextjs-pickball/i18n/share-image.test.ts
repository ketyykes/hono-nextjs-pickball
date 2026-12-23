import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { routing } from "@/i18n/routing";
import { openGraphFor } from "@/i18n/seo";

const PNG_SIGNATURE = "89504e470d0a1a0a";
const MAX_BYTES = 300 * 1024;

describe("分享預覽圖檔案", () => {
	it("兩語系的分享預覽圖為 1200×630 的 PNG 且不超過 300 KB", () => {
		for (const locale of routing.locales) {
			const [image] = openGraphFor(locale, { siteName: "", imageAlt: "" }).images;
			const file = readFileSync(join(process.cwd(), "public", image.url));
			expect(file.subarray(0, 8).toString("hex"), locale).toBe(PNG_SIGNATURE);
			// PNG 的寬高固定寫在 IHDR 區塊，位移 16 與 20
			const size = { width: file.readUInt32BE(16), height: file.readUInt32BE(20) };
			expect(size, locale).toEqual({ width: 1200, height: 630 });
			expect(size, locale).toEqual({ width: image.width, height: image.height });
			expect(file.byteLength, locale).toBeLessThanOrEqual(MAX_BYTES);
		}
	});
});
