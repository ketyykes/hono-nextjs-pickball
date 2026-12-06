import { describe, it, expect, vi } from "vitest";

import { openGraphFor } from "@/i18n/seo";
import type { Locale } from "@/i18n/routing";
import messagesZh from "@/messages/zh-TW.json";
import messagesEn from "@/messages/en.json";

// 隔離字型與 CSS，只測 generateMetadata
vi.mock("../site-document", () => ({
	SiteDocument: () => null,
}));

import { generateMetadata } from "./layout";

function paramsFor(locale: Locale) {
	return { params: Promise.resolve({ locale }) };
}

describe("全站預設 metadata", () => {
	it("全站預設 metadata 兩個語系皆不設定 robots 並依語系輸出 Open Graph 語系", async () => {
		const expectedSite = {
			"zh-TW": messagesZh.site,
			en: messagesEn.site,
		} as const;
		for (const locale of ["zh-TW", "en"] as const) {
			const metadata = await generateMetadata(paramsFor(locale));
			expect("robots" in metadata, locale).toBe(false);
			expect(metadata.openGraph, locale).toEqual(openGraphFor(locale));
			expect(metadata.title, locale).toBe(expectedSite[locale].metaTitle);
			expect(metadata.description, locale).toBe(expectedSite[locale].metaDescription);
			expect(metadata.icons, locale).toEqual({ icon: "/icon.svg" });
		}
	});
});
