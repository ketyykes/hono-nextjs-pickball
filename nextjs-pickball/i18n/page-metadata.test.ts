import { describe, it, expect } from "vitest";
import enMessages from "@/messages/en.json";
import { pageMetadata } from "./page-metadata";

describe("pageMetadata", () => {
	it("依語系回傳 namespace 的 metaTitle 與 metaDescription", async () => {
		const metadata = await pageMetadata("en", "scoreboard");

		expect(metadata).toEqual({
			title: "Scoreboard | Pickleball Guide",
			description: enMessages.scoreboard.metaDescription,
		});
		expect(Object.keys(metadata)).toEqual(["title", "description"]);
	});

	it("namespace 沒有 metaDescription 時不輸出 description，額外欄位原樣併入", async () => {
		const robots = { index: false, follow: false };
		const metadata = await pageMetadata("zh-TW", "login", { robots });

		expect(metadata).toEqual({ title: "登入 | 匹克球指南", robots });
		expect("description" in metadata).toBe(false);
	});
});
