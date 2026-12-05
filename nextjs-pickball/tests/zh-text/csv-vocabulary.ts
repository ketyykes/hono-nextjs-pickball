// 只供測試與 E2E 使用：以與舊匯出同名的方式提供中文 CSV 標題，值一律取自詞彙資料模組。
// 不得匯入 next-intl：E2E 以 CJS 載入本檔。
import { CSV_VOCABULARY, HISTORY_CSV_HEADER_KEYS } from "@/lib/matchmaker/csv-vocabulary";

const zhTwVocabulary = CSV_VOCABULARY["zh-TW"];

/** 名單 CSV 的五個中文標題欄名稱。 */
export const ROSTER_CSV_HEADERS = zhTwVocabulary.rosterHeaders;

/** 歷史 CSV 的 11 個中文標題，順序固定。 */
export const HISTORY_CSV_HEADERS: readonly string[] = HISTORY_CSV_HEADER_KEYS.map(
	(key) => zhTwVocabulary.historyHeaders[key],
);
