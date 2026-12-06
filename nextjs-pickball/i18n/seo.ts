import type { Locale } from "@/i18n/routing";

export interface LocaleOpenGraph {
	locale: string;
	alternateLocale: string[];
}

// Open Graph 的語系值格式為 language_TERRITORY，與網址用的 zh-TW 不同
const OPEN_GRAPH_LOCALES: Record<Locale, string> = {
	"zh-TW": "zh_TW",
	en: "en_US",
};

/** 依語系輸出 og:locale，並把另一個語系宣告為替代語系。 */
export function openGraphFor(locale: Locale): LocaleOpenGraph {
	const alternateLocale = Object.entries(OPEN_GRAPH_LOCALES)
		.filter(([key]) => key !== locale)
		.map(([, value]) => value);
	return { locale: OPEN_GRAPH_LOCALES[locale], alternateLocale };
}
