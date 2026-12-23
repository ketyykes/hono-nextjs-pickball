import { describe, it, expect } from "vitest";
import { openGraphFor } from "@/i18n/seo";

const TEXT = { siteName: "Site name", imageAlt: "Image description" };

describe("openGraphFor", () => {
	it("中文語系的 Open Graph 語系為 zh_TW 並宣告英文替代語系", () => {
		expect(openGraphFor("zh-TW", TEXT)).toMatchObject({ locale: "zh_TW", alternateLocale: ["en_US"] });
	});

	it("英文語系的 Open Graph 語系為 en_US 並宣告中文替代語系", () => {
		expect(openGraphFor("en", TEXT)).toMatchObject({ locale: "en_US", alternateLocale: ["zh_TW"] });
	});

	it("依語系輸出分享預覽圖、網站名稱與類型", () => {
		for (const locale of ["zh-TW", "en"] as const) {
			const { type, siteName, images } = openGraphFor(locale, TEXT);
			expect({ type, siteName, images }, locale).toEqual({
				type: "website",
				siteName: "Site name",
				images: [
					{
						url: `/share-preview-${locale}.png`,
						width: 1200,
						height: 630,
						alt: "Image description",
						type: "image/png",
					},
				],
			});
		}
	});
});
