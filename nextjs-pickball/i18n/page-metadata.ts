import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import type { PlayerType } from "@/lib/quiz/player-type";

/** 有 metaTitle 的 namespace；新增頁面時在此加一筆 */
type PageNamespace =
	| "login"
	| "scoreboard"
	| "tour"
	| "quiz"
	| "quiz.daily"
	| "quiz.scoreCall"
	| "cheatsheet"
	| "rulings"
	| "drills"
	| "warmup"
	| "bingo"
	| "openPlay"
	| "faq"
	| "racketSwitch"
	| "courtSetup"
	| "courtSign"
	| "glossary"
	| "tools"
	| "rotation"
	| "tournament"
	| "tournamentDraw"
	| "teamNames"
	| "signupPost"
	| "typeQuiz"
	| `playerTypes.${PlayerType}`
	| "health"
	| "notFound"
	| "matchStage"
	| "players"
	| "matchmakerHistory"
	| "matchmakerStats"
	| "matchmakerData"
	| "liveBoard";

/**
 * 依語系產生頁面 metadata。
 * 沒有值的欄位不能以 undefined 出現：Next 的 metadata 是淺層合併，
 * undefined 會蓋掉 layout 給的欄位（如 description 會被蓋成空值）；
 * openGraph 只能由 layout 提供，頁面一設就會整個取代。
 */
export async function pageMetadata(
	locale: Locale,
	namespace: PageNamespace,
	extra: Pick<Metadata, "robots" | "alternates"> = {},
): Promise<Metadata> {
	const t = await getTranslations({ locale, namespace });
	const metadata: Metadata = { title: t("metaTitle"), ...extra };
	if (t.has("metaDescription")) {
		metadata.description = t("metaDescription");
	}
	return metadata;
}
