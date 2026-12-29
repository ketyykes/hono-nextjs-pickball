import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TOOL_GROUPS } from "@/data/tools";
import { PLAYER_TYPE_SLUGS } from "@/lib/quiz/player-type";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import renderedText from "./share-images.generated.json";
import { readMessage, SHARE_PAGES, shareImageFile, shareImageText } from "./share-images";

const MESSAGES = { "zh-TW": zh, en } as const;
const LOCALES = ["zh-TW", "en"] as const;
const PUBLIC_DIR = join(process.cwd(), "public");
const MAX_BYTES = 120 * 1024;
const pages = Object.values(SHARE_PAGES);
const REBUILD = "在 nextjs-pickball/ 執行 node scripts/build-share-images.mjs 重新產生";

/** 由 JPEG 的 SOF 區段讀出寬高。 */
function jpegSize(file: Buffer): { width: number; height: number } {
	let offset = 2;
	while (offset < file.length) {
		const marker = file[offset + 1];
		if (marker >= 0xc0 && marker <= 0xc3) {
			return { height: file.readUInt16BE(offset + 5), width: file.readUInt16BE(offset + 7) };
		}
		offset += 2 + file.readUInt16BE(offset + 2);
	}
	throw new Error("找不到 JPEG 的尺寸");
}

describe("各頁的分享預覽圖", () => {
	it("工具總覽列出的每一頁與每一種球友類型都有", () => {
		const slugs = pages.map(({ slug }) => slug);
		expect(new Set(slugs).size).toBe(slugs.length);
		const toolSlugs = TOOL_GROUPS.flatMap(({ tools }) => tools.map(({ href }) => href.slice(1).replaceAll("/", "-")));
		const typeSlugs = Object.values(PLAYER_TYPE_SLUGS).map((slug) => `quiz-type-${slug}`);
		expect([...slugs].sort()).toEqual(["tools", ...toolSlugs, ...typeSlugs].sort());
	});

	it("圖上有網站名稱，六種球友類型的底色各不相同", () => {
		expect(shareImageText(zh, SHARE_PAGES.faq).brand).toBe(zh.navbar.brand);
		const backgrounds = pages.flatMap((page) => ("background" in page ? [page.background] : []));
		expect(backgrounds).toHaveLength(Object.keys(PLAYER_TYPE_SLUGS).length);
		expect(new Set(backgrounds).size).toBe(backgrounds.length);
	});

	it("每一張都是 1200×630 的 JPEG，沒有多餘或缺少的檔案", () => {
		const expected = pages.flatMap(({ slug }) => LOCALES.map((locale) => shareImageFile(slug, locale)));
		expect(readdirSync(join(PUBLIC_DIR, "share")).map((file) => `/share/${file}`).sort()).toEqual([...expected].sort());
		for (const path of expected) {
			const file = readFileSync(join(PUBLIC_DIR, path));
			expect(file.subarray(0, 2).toString("hex"), path).toBe("ffd8");
			expect(jpegSize(file), path).toEqual({ width: 1200, height: 630 });
			expect(file.byteLength, path).toBeLessThanOrEqual(MAX_BYTES);
		}
	});

	it("圖上的文字與目前的翻譯檔相同", () => {
		const current = Object.fromEntries(
			pages.flatMap((page) => LOCALES.map((locale) => [shareImageFile(page.slug, locale), shareImageText(MESSAGES[locale], page)])),
		);
		expect(renderedText, REBUILD).toEqual(current);
	});

	it("讀不到的翻譯 key 會丟出錯誤", () => {
		expect(readMessage(zh, "tools.faq.name")).toBe(zh.tools.faq.name);
		expect(() => readMessage(zh, "tools.noSuchTool.name")).toThrow("tools.noSuchTool.name");
	});
});
