import type { Locale } from "@/i18n/routing";

// 語系切換鈕上的語言名稱：各自以該語言書寫，依術語表不翻譯，
// 因此不放進翻譯檔，也是允許清單中唯一新增的永久例外。
export const LOCALE_NATIVE_NAMES: Record<Locale, string> = {
	"zh-TW": "繁體中文",
	en: "English",
};
