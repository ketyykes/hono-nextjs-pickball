import { describe, it, expect } from "vitest";
import enMessages from "@/messages/en.json";
import { pageMetadata } from "./page-metadata";

describe("pageMetadata", () => {
	it("依語系回傳 namespace 的 metaTitle 與 metaDescription", async () => {
		const metadata = await pageMetadata("en", "players");

		expect(metadata).toEqual({
			title: enMessages.players.metaTitle,
			description: enMessages.players.metaDescription,
		});
		expect(Object.keys(metadata)).toEqual(["title", "description"]);
	});

	it("有自己預覽圖的頁面回傳完整的 openGraph，替代文字為圖上的文字", async () => {
		const { openGraph } = await pageMetadata("en", "playerTypes.slowCooker");
		const { name, tagline } = enMessages.playerTypes.slowCooker;

		expect(openGraph).toEqual({
			type: "website",
			siteName: enMessages.navbar.brand,
			locale: "en_US",
			alternateLocale: ["zh_TW"],
			images: [
				{
					url: "/share/quiz-type-slow-cooker-en.jpg",
					width: 1200,
					height: 630,
					alt: `${name} ${tagline}`,
					type: "image/jpeg",
				},
			],
		});
	});

	it("namespace 沒有 metaDescription 時不輸出 description，額外欄位原樣併入", async () => {
		const robots = { index: false, follow: false };
		const metadata = await pageMetadata("zh-TW", "login", { robots });

		expect(metadata).toEqual({ title: "登入 | 匹克球指南", robots });
		expect("description" in metadata).toBe(false);
	});
});
