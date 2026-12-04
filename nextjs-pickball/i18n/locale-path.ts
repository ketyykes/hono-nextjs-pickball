import type { Locale } from "@/i18n/html-lang";
import { routing } from "@/i18n/routing";

export interface SplitLocalePath {
	locale: Locale;
	href: string;
}

/**
 * 把從 DOM 取得、可能已帶語系前綴的站內路徑拆成語系與去前綴路徑，
 * 供 i18n 的 router 以 locale 參數導覽，避免前綴被重複加上。
 * 只辨識完整的路徑段（/en、/en/…、/en?…、/en#…），/english 這類前綴相似的路徑視為預設語系。
 */
export function splitLocalePrefix(path: string): SplitLocalePath {
	const prefixedLocales = routing.locales.filter((locale) => locale !== routing.defaultLocale);
	for (const locale of prefixedLocales) {
		const prefix = `/${locale}`;
		if (!path.startsWith(prefix)) {
			continue;
		}
		const rest = path.slice(prefix.length);
		if (rest === "") {
			return { locale, href: "/" };
		}
		if (rest.startsWith("/")) {
			return { locale, href: rest };
		}
		if (rest.startsWith("?") || rest.startsWith("#")) {
			return { locale, href: `/${rest}` };
		}
	}
	return { locale: routing.defaultLocale, href: path };
}
