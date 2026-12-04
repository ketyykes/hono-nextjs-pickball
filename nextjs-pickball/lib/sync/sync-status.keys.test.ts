import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import { syncStatusMessageKey, type SyncStatus } from "./sync-status";

describe("syncStatusMessageKey", () => {
	it("syncStatusMessageKey 對需要提示的狀態回傳 sync namespace 的 key，其餘回傳 null", () => {
		const expected: Record<SyncStatus, string | null> = {
			local: null,
			synced: null,
			saving: null,
			loading: "loading",
			retrying: "retrying",
			conflict: "conflict",
			"load-failed": "loadFailed",
			rejected: "rejected",
		};

		for (const [status, key] of Object.entries(expected)) {
			const actual = syncStatusMessageKey(status as SyncStatus);
			expect(actual, status).toBe(key);
			if (actual !== null) {
				expect(Object.keys(zhTW.sync), `zh-TW 缺 sync.${actual}`).toContain(actual);
				expect(Object.keys(en.sync), `en 缺 sync.${actual}`).toContain(actual);
			}
		}
		expect(Object.keys(expected)).toHaveLength(8);
	});

	// regression guard：變更前的 sync-status.ts 本來就不匯入 next-intl 與翻譯檔，
	// 此 it 守的是之後不得以「匯入翻譯檔取字串」走捷徑。
	it("sync-status 只以型別匯入翻譯檔且不匯入 next-intl", () => {
		const source = readFileSync(resolve(process.cwd(), "lib/sync/sync-status.ts"), "utf-8");

		expect(source).not.toMatch(/from\s+["']next-intl/);
		const messageImports = source
			.split("\n")
			.filter((line) => /^\s*import\b/.test(line) && line.includes("messages/"));
		for (const line of messageImports) {
			expect(line.trimStart(), line).toMatch(/^import type\b/);
		}
	});
});
