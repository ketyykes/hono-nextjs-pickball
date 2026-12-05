// 匯出圖文字物件：把 matchmakerExport 的 ICU 訊息組成 lib 層 buildExportScene 要求的 ExportSceneText。
// 放在元件層是因為 lib 不得依語系取字；列舉值（format、winner）一律以 select 的分支名傳入，
// 不把翻譯後的字串當參數丟進另一句。
import type { useTranslations } from "next-intl";
import type { MatchFormat } from "@pickball/core/matchmaker/allocation-types";
import type { ExportSceneText } from "@/lib/matchmaker/export-scene";

/** `matchmakerExport` namespace 的翻譯函式；元件端的 useTranslations 與 createTranslator 皆可指派。 */
export type ExportTranslator = ReturnType<typeof useTranslations<"matchmakerExport">>;

// 以 Record<MatchFormat, …> 窮舉：核心新增對戰方式時型別會報錯，避免被 ICU 的 other 分支默默顯示成雙打。
const FORMAT_SELECT = { singles: "singles", doubles: "doubles" } as const satisfies Record<MatchFormat, string>;

export function createExportSceneText(t: ExportTranslator): ExportSceneText {
	return {
		appName: t("scene.appName"),
		title: (roundNumber, format) => t("scene.title", { round: roundNumber, format: FORMAT_SELECT[format] }),
		courtLabel: (courtNumber) => t("scene.court", { number: courtNumber }),
		status: (scores, winner) => t("scene.status", { a: scores.teamA, b: scores.teamB, winner }),
		incompleteStatus: t("scene.incomplete"),
		missingPlayerName: t("scene.missingPlayer"),
	};
}
