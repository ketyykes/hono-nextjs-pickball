// CSV 的語系詞彙：標題列、性別寫法、儲存格標籤與分隔符。
//
// 本模組與兩個語系檔只含資料，SHALL NOT 匯入 next-intl 或 React——Playwright 以 CJS 載入
// E2E 時會匯入這些檔案，而且匯入名單 CSV 時必須同時辨識所有語系的標題，lib 層因此要能
// 直接拿到每個語系的詞彙，不能經由翻譯檔。
//
// 英文比分分隔符用 en dash（U+2013，例：`11–7`），原因有三：
// 1. 英文詞彙不得含中日韓字元，所以不能沿用中文的全形冒號「：」。
// 2. 半形 `:` 會被試算表轉成時間（`11:7` → `11:07`），且轉型後不可逆。
// 3. 半形 `-` 或 `/` 會被轉成日期。
// en dash 不是任何 locale 的時間或日期分隔符，試算表會當成純文字。後人若以為它是筆誤而
// 改回半形符號，會讓比分欄在 Excel／Google Sheets 被轉型；csv-vocabulary.test.ts 鎖住此值。
//
// 目前沒有讀取歷史 CSV 的功能（只匯出歷史、匯入名單，名單 CSV 沒有比分欄），所以不為
// 比分分隔符定義任何匯入行為。日後若新增歷史 CSV 匯入，必須為比分欄補測試。

import type { Locale } from "@/i18n/routing";
import type { DoublesComposition, MatchFormat } from "@pickball/core/matchmaker/allocation-types";
import type { Gender } from "@pickball/core/matchmaker/types";
import { EN_CSV_VOCABULARY } from "./csv-vocabulary.en";
import { ZH_TW_CSV_VOCABULARY } from "./csv-vocabulary.zh-TW";

/** 歷史 CSV 11 個欄位的順序；標題列與資料列都依此順序產生，避免兩處各自維護而漂移。 */
export const HISTORY_CSV_HEADER_KEYS = [
	"date",
	"time",
	"format",
	"doublesComposition",
	"court",
	"teamAPlayers",
	"teamBPlayers",
	"score",
	"winner",
	"ratingBefore",
	"ratingAfter",
] as const;

export type HistoryCsvHeaderKey = (typeof HISTORY_CSV_HEADER_KEYS)[number];

export type RosterCsvHeaderKey = "name" | "gender" | "rating" | "colorFrom" | "colorTo";

export interface CsvVocabulary {
	/** 名單 CSV 的 5 個標題欄名稱。 */
	readonly rosterHeaders: Readonly<Record<RosterCsvHeaderKey, string>>;
	/**
	 * 性別欄可接受的寫法，以正規化後的性別為鍵；比對時一律 trim＋小寫，
	 * 所以這裡的值要寫成小寫。匯入時所有語系的寫法都接受。
	 */
	readonly genderWords: Readonly<Record<Gender, readonly string[]>>;
	/** 歷史 CSV 的 11 個標題欄名稱，順序見 HISTORY_CSV_HEADER_KEYS。 */
	readonly historyHeaders: Readonly<Record<HistoryCsvHeaderKey, string>>;
	/** 歷史 CSV 儲存格內的文字標籤。 */
	readonly cells: {
		readonly format: Readonly<Record<MatchFormat, string>>;
		readonly doublesComposition: Readonly<Record<DoublesComposition, string>>;
		/** 第一隊、第二隊，順序與 teamA、teamB 對應。 */
		readonly teams: readonly [string, string];
		readonly draw: string;
	};
	/** 同一欄內多位球員姓名或多筆分數之間的分隔符。 */
	readonly multiValueSeparator: string;
	/** 比分欄 scoreA 與 scoreB 之間的分隔符。 */
	readonly scoreSeparator: string;
}

export const CSV_VOCABULARY: Record<Locale, CsvVocabulary> = {
	"zh-TW": ZH_TW_CSV_VOCABULARY,
	en: EN_CSV_VOCABULARY,
};
