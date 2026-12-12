import { describe, it, expect } from "vitest";

import type { Locale } from "@/i18n/routing";
import zh from "@/messages/zh-TW.json";
import en from "@/messages/en.json";

import { generateMetadata } from "./page";

describe("看板頁 generateMetadata", () => {
	it("看板頁 metadata 兩語系皆為 noindex 與 no-referrer 並取 liveBoard 標題", async () => {
		const expectedTitle: Record<Locale, string> = {
			"zh-TW": zh.liveBoard.metaTitle,
			en: en.liveBoard.metaTitle,
		};
		for (const locale of ["zh-TW", "en"] as const) {
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title, locale).toBe(expectedTitle[locale]);
			expect(metadata.robots, locale).toEqual({ index: false, follow: false });
			expect(metadata.referrer, locale).toBe("no-referrer");
			// 頁面一回傳 openGraph 就會整個取代 layout 的，og:locale 會消失
			expect("openGraph" in metadata, locale).toBe(false);
		}
	});
});
