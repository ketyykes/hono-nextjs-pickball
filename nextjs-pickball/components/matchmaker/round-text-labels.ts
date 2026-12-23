// 分享文字的介面文字：把 matchmakerExport 的 ICU 訊息組成 lib 層 buildRoundText 要求的 RoundTextLabels。
import { createExportSceneText, type ExportTranslator } from "@/components/matchmaker/export-scene-text";
import type { RoundTextLabels } from "@/lib/matchmaker/round-text";

export function createRoundTextLabels(t: ExportTranslator): RoundTextLabels {
	// 標題與替代姓名和匯出圖用同一則翻譯
	const { title, missingPlayerName } = createExportSceneText(t);
	return {
		title,
		missingPlayerName,
		court: (courtNumber, teamA, teamB) => t("roundText.court", { number: courtNumber, teamA, teamB }),
		courtWithScore: (courtNumber, teamA, teamB, scores) =>
			t("roundText.courtWithScore", { number: courtNumber, teamA, teamB, a: scores.teamA, b: scores.teamB }),
		resting: (names) => t("roundText.resting", { names }),
		link: (url) => t("roundText.link", { url }),
		partnerSeparator: t("roundText.partnerSeparator"),
		nameSeparator: t("roundText.nameSeparator"),
	};
}
