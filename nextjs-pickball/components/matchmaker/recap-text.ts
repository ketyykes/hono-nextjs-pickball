// 戰報圖片的文字：把 matchmakerHistory.recap 的翻譯組成 lib 層需要的 RecapText。
// 放在元件層是因為 lib 不依語系取字（同 export-scene-text.ts）。
import type { useTranslations } from "next-intl";
import type { RecapText } from "@/lib/matchmaker/recap-scene";
import { SITE_ORIGIN } from "@/lib/site-origin";

export type RecapTranslator = ReturnType<typeof useTranslations<"matchmakerHistory.recap">>;

export function createRecapText(t: RecapTranslator, locale: string): RecapText {
	const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "full" });
	return {
		siteName: t("siteName"),
		siteUrl: new URL(SITE_ORIGIN).host,
		title: t("title"),
		nameSeparator: t("nameSeparator"),
		matchesLabel: t("matchesLabel"),
		playersLabel: t("playersLabel"),
		pointsLabel: t("pointsLabel"),
		longestWinStreak: t("longestWinStreak"),
		mostPlayed: t("mostPlayed"),
		topPartners: t("topPartners"),
		date: (playedAt) => dateFormat.format(new Date(playedAt)),
		closestMatch: (count) => t("closestMatch", { count }),
		wins: (count) => t("wins", { count }),
		matches: (count) => t("matches", { count }),
		tiedPlayers: (count) => t("tiedPlayers", { count }),
		tiedPairs: (count) => t("tiedPairs", { count }),
		hiddenPlayer: (number) => t("hiddenPlayer", { number }),
	};
}
