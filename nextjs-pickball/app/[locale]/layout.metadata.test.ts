import type { Metadata } from "next";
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
import { generateMetadata as generateLoginMetadata } from "./login/page";
import { generateMetadata as generateScoreboardMetadata } from "./scoreboard/page";
import { generateMetadata as generateTourMetadata } from "./tour/page";
import { generateMetadata as generateQuizMetadata } from "./quiz/page";
import { generateMetadata as generateHealthMetadata } from "./health/page";
import { generateMetadata as generateNotFoundMetadata } from "./not-found";

type PageGenerateMetadata = (props: { params: Promise<{ locale: Locale }> }) => Promise<Metadata>;

const PAGE_GENERATORS: ReadonlyArray<readonly [string, PageGenerateMetadata]> = [
	["login", generateLoginMetadata],
	["scoreboard", generateScoreboardMetadata],
	["tour", generateTourMetadata],
	["quiz", generateQuizMetadata],
	["health", generateHealthMetadata],
	["not-found", generateNotFoundMetadata],
];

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

	// Next 的 metadata 淺層合併：頁面一回傳 openGraph 就會整個取代 layout 的，og:locale 會消失
	it("各頁 generateMetadata 不回傳 openGraph", async () => {
		for (const [name, generate] of PAGE_GENERATORS) {
			for (const locale of ["zh-TW", "en"] as const) {
				const metadata = await generate(paramsFor(locale));
				expect("openGraph" in metadata, `${name} ${locale}`).toBe(false);
			}
		}
	});
});
