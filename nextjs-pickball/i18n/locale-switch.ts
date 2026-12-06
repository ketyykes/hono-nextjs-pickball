import { routing, type Locale } from "@/i18n/routing";
import { splitLocalePrefix } from "@/i18n/locale-path";

/** 回傳 routing.locales 中另一個語系（目前只有兩個語系）。 */
export function switchTargetLocale(locale: Locale): Locale {
	const other = routing.locales.find((candidate) => candidate !== locale);
	return other ?? routing.defaultLocale;
}

/**
 * 計算切換到目標語系後的網址。currentPath 為「路徑＋查詢字串＋錨點」，可帶或不帶語系前綴；
 * 查詢字串與錨點原樣保留。
 */
export function localeSwitchHref(currentPath: string, target: Locale): string {
	const { href } = splitLocalePrefix(currentPath);
	if (target === routing.defaultLocale) {
		return href;
	}
	const prefix = `/${target}`;
	// 首頁（含只有查詢字串或錨點）為 /en 而非 /en/
	if (href === "/") {
		return prefix;
	}
	if (href.startsWith("/?") || href.startsWith("/#")) {
		return `${prefix}${href.slice(1)}`;
	}
	return `${prefix}${href}`;
}
