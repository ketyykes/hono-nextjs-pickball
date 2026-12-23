import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const LONG_TERM_CACHE = "public,max-age=31536000,immutable";

/** 讀出 `_headers` 各路徑的 Cache-Control：不縮排的行是路徑，其下縮排的行是標頭。 */
function readCacheControlByPath(): Map<string, string> {
	const text = readFileSync(join(process.cwd(), "public", "_headers"), "utf-8");
	const cacheControlByPath = new Map<string, string>();
	let currentPath = "";
	for (const line of text.split("\n")) {
		const content = line.trim();
		if (content === "" || content.startsWith("#")) continue;
		if (!/^\s/.test(line)) {
			currentPath = content;
			continue;
		}
		const separator = content.indexOf(":");
		if (content.slice(0, separator).toLowerCase() === "cache-control") {
			cacheControlByPath.set(currentPath, content.slice(separator + 1).trim());
		}
	}
	return cacheControlByPath;
}

describe("靜態資源的快取標頭", () => {
	it("帶雜湊的建置檔設為快取一年且不重新驗證", () => {
		expect(readCacheControlByPath().get("/_next/static/*")).toBe(LONG_TERM_CACHE);
	});

	it("長效快取只套用到 /_next/static/ 的檔案", () => {
		// 比對全部規則而不只篩選 immutable：其他路徑只設很長的 max-age，舊內容一樣無法收回
		expect([...readCacheControlByPath()]).toEqual([["/_next/static/*", LONG_TERM_CACHE]]);
	});
});
