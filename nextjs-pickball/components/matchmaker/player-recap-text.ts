// 個人戰績圖片的文字；共用的部分取自今日戰報（recap-text.ts）。
import type { useTranslations } from "next-intl";
import type { PlayerRecapText } from "@/lib/matchmaker/player-recap-scene";
import { createRecapText } from "./recap-text";
import type { RecapTranslator } from "./recap-text";

type PlayerRecapTranslator = ReturnType<typeof useTranslations<"matchmakerStats.playerRecap">>;

export function createPlayerRecapText(
	t: PlayerRecapTranslator,
	tRecap: RecapTranslator,
	locale: string,
): PlayerRecapText {
	// 月份用縮寫：英文全名的跨年日期會超出圖片寬度
	const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
	return {
		...createRecapText(tRecap, locale),
		title: t("title"),
		matchesLabel: t("matchesLabel"),
		winsLabel: t("winsLabel"),
		pointsLabel: t("pointsLabel"),
		topPartner: t("topPartner"),
		closestWin: (count) => t("closestWin", { count }),
		// 不用 formatRange：中文跨日會改成斜線格式，與單日的寫法不一致
		dateRange: (firstPlayedAt, latestPlayedAt) => {
			const first = dateFormat.format(new Date(firstPlayedAt));
			const latest = dateFormat.format(new Date(latestPlayedAt));
			return first === latest ? first : `${first} – ${latest}`;
		},
	};
}
