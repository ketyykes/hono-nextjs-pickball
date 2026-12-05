// 只供測試使用：以中文文字物件呼叫正式的 buildExportScene，讓既有的中文輸出測試維持原樣。
import { createTranslator } from "next-intl";
import { createExportSceneText } from "@/components/matchmaker/export-scene-text";
import { buildExportScene as buildExportSceneWithText } from "@/lib/matchmaker/export-scene";
import zhTW from "@/messages/zh-TW.json";
import type { Round } from "@pickball/core/matchmaker/round-types";
import type { Player } from "@pickball/core/matchmaker/types";

const zhText = createExportSceneText(
	createTranslator({ locale: "zh-TW", messages: zhTW, namespace: "matchmakerExport" }),
);

export const EXPORT_APP_NAME = zhText.appName;

export function buildExportScene(round: Round, players: readonly Player[]) {
	return buildExportSceneWithText(round, players, zhText);
}
