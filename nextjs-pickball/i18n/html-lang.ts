import type { routing } from "@/i18n/routing";

export type Locale = (typeof routing.locales)[number];

// 中文沿用既有的 zh-Hant（繁體字形），不直接拿語系代碼當 lang
const HTML_LANG_BY_LOCALE: Record<Locale, string> = {
	"zh-TW": "zh-Hant",
	en: "en",
};

/** 語系對應 <html lang> 的值。 */
export function htmlLangOf(locale: Locale): string {
	return HTML_LANG_BY_LOCALE[locale];
}
