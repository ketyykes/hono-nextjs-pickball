import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";

/** 有 metaTitle 的 namespace；新增頁面時在此加一筆 */
type PageNamespace = "login" | "scoreboard" | "tour" | "quiz" | "health" | "notFound";

/**
 * 依語系產生頁面 metadata。
 * 沒有值的欄位不能以 undefined 出現：Next 的 metadata 是淺層合併，
 * undefined 會蓋掉 layout 依語系給的 robots，
 * description: undefined 也會把 layout 的 description 蓋成空值。
 */
export async function pageMetadata(
	locale: Locale,
	namespace: PageNamespace,
	extra: Pick<Metadata, "robots"> = {},
): Promise<Metadata> {
	const t = await getTranslations({ locale, namespace });
	const metadata: Metadata = { title: t("metaTitle"), ...extra };
	if (t.has("metaDescription")) {
		metadata.description = t("metaDescription");
	}
	return metadata;
}
