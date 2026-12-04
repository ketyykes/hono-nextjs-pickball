import { defineRouting } from "next-intl/routing";

// 唯一的語系設定：中文為預設且網址不帶前綴，英文走 /en。
// 關閉自動偵測，避免靜態頁面因讀取 Accept-Language 而退化為動態。
export const routing = defineRouting({
	locales: ["zh-TW", "en"],
	defaultLocale: "zh-TW",
	localePrefix: "as-needed",
	localeDetection: false,
	// 不寫 NEXT_LOCALE cookie：語系只由網址決定，避免回應帶 Set-Cookie 影響快取
	localeCookie: false,
});

export type Locale = (typeof routing.locales)[number];
