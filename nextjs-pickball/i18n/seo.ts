import type { Locale } from "@/i18n/html-lang";

export interface LocaleRobots {
	index: boolean;
	follow: boolean;
}

/** 英文版開放入口前不進搜尋索引；中文頁維持原狀，不多出 robots 設定。 */
export function robotsForLocale(locale: Locale): LocaleRobots | undefined {
	if (locale === "en") {
		return { index: false, follow: false };
	}
	return undefined;
}
