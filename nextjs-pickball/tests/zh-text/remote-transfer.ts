// 既有測試在中文語系下驗證雲端歷史 CSV，所以語系固定為 zh-TW；其餘匯出由後續補上。
import { buildRemoteHistoryCsv as buildRemoteHistoryCsvWithLocale } from "@/lib/matchmaker/remote-transfer";

export function buildRemoteHistoryCsv(userId: string) {
	return buildRemoteHistoryCsvWithLocale(userId, "zh-TW");
}
