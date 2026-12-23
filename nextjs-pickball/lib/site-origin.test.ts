import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SITE_ORIGIN } from "@/lib/site-origin";

describe("SITE_ORIGIN", () => {
	it("正式站網址為 https 且不帶路徑與尾斜線", () => {
		const url = new URL(SITE_ORIGIN);
		expect(url.protocol).toBe("https:");
		expect(url.origin).toBe(SITE_ORIGIN);
	});

	it("README 記載的正式站網址與設定相同", () => {
		const readme = readFileSync(join(process.cwd(), "..", "README.md"), "utf-8");
		expect(readme).toContain(`輸入 ${SITE_ORIGIN}（無尾端斜線）`);
	});
});
