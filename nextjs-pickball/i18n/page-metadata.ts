import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { openGraphFor } from "@/i18n/seo";
import { SHARE_PAGES, shareImageFile } from "@/i18n/share-images";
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
	| "ruleChanges"
	| "drills"
	| "warmup"
	| "bingo"
	| "openPlay"
	| "faq"
	| "racketSwitch"
	| "courtSetup"
	| "courtSign"
	| "glossary"
	| "paddleSize"
	| "tools"
	| "rotation"
	| "kingCourt"
	| "tournament"
	| "tournamentDraw"
	| "teamNames"
	| "award"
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

function hasShareImage(namespace: string): namespace is keyof typeof SHARE_PAGES {
	return Object.hasOwn(SHARE_PAGES, namespace);
}

/**
 * 依語系產生頁面 metadata。
 * 沒有值的欄位不能以 undefined 出現：Next 的 metadata 是淺層合併，
 * undefined 會蓋掉 layout 給的欄位（如 description 會被蓋成空值）；
 * openGraph 一設就會整個取代 layout 的，所以有自己預覽圖的頁面由 openGraphFor 產生完整內容，各頁不要自己設。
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
	if (hasShareImage(namespace)) {
		const { slug, title, subtitle } = SHARE_PAGES[namespace];
		const tRoot = await getTranslations({ locale });
		metadata.openGraph = openGraphFor(
			locale,
			{ siteName: tRoot("navbar.brand"), imageAlt: `${tRoot(title)} ${tRoot(subtitle)}` },
			{ url: shareImageFile(slug, locale), type: "image/jpeg" },
		);
	}
	return metadata;
}
