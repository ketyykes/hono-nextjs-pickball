// 歷史賽果 → CSV 列（9.3.1 的欄位對應）。序列化（BOM、跳脫、換行）一律委派 csv.ts 的
// toCsv，本模組完全不知道那些規則的存在。

import { toCsv } from "./csv";
import type { Locale } from "@/i18n/routing";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import { CSV_VOCABULARY, HISTORY_CSV_HEADER_KEYS } from "./csv-vocabulary";
import type { CsvVocabulary, HistoryCsvHeaderKey } from "./csv-vocabulary";

/*
 * 同一欄內多筆數值（球員姓名／分數）的分隔符（中文「、」、英文「; 」）與比分欄的分隔符
 * 都取自 csv-vocabulary.ts 的語系詞彙。多值分隔符不用逗號，是因為逗號已是 csv.ts 的欄位
 * 分隔符——欄內若也用逗號，該欄就得被 toCsv 的跳脫規則包住引號，在試算表裡反而較難一眼
 * 讀出多人姓名或分數的分界。
 *
 * 比分分隔符 SHALL NOT 用半形冒號 `:`——`11:7` 符合 Excel／Google Sheets 的 `h:mm`
 * 時間樣式，匯入時會被自動轉型成時間值（顯示成 `11:07`），且轉型後原始文字不可逆。也
 * SHALL NOT 用 `-` 或 `/`，那兩者會被誤判為日期（例如 11 月 7 日）。中文用全形冒號，
 * 英文用 en dash（U+2013）：兩者都不是任何 locale 的時間或日期分隔符，試算表會當成純文字；
 * 英文檔不得含中日韓字元，所以不能沿用全形冒號。
 */

/**
 * 賽前／賽後分數欄的小數位數，沿用 rating 既有的顯示精度（見 HistoryRecordCard.tsx
 * 的 `ratingBefore.toFixed(2)`／`ratingAfter.toFixed(2)`）——CSV 與畫面顯示的小數位數
 * 需一致，避免使用者比對時誤以為兩處數字不同。
 */
const RATING_DECIMAL_PLACES = 2;

/**
 * 建立換算 playedAt（UTC 瞬間）用的 Intl 格式化器。時區由呼叫端注入（見 historyToCsv
 * 的 options.timeZone），而非讀執行環境的預設時區——使用者匯出與檢視 App 是在同一台
 * 裝置、同一個時區，CSV 與畫面（HistoryRecordCard.tsx）的數字必須一致；注入時區也讓
 * 測試能以固定值斷言，不必依賴跑測試的機器時區。
 *
 * 用 `formatToParts` 而非 `Date` 的 `getHours()` 等 getter，是因為那些 getter 一律讀
 * 「執行行程」的本地時區、無法注入指定時區；`hourCycle: "h23"` 確保 00:00 一律輸出
 * `00`，不會出現部分 locale 對午夜的 `24` 表示法。
 */
function createPlayedAtFormatter(timeZone: string): Intl.DateTimeFormat {
	return new Intl.DateTimeFormat("en-US", {
		timeZone,
		hourCycle: "h23",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
	});
}

/**
 * 由 playedAt 換算出指定時區的日期與時間文字。每列只呼叫一次（呼叫端負責傳入
 * 共用的 formatter，且只在 historyToCsv 的 row 迴圈內建立一次 context），
 * 避免同一筆 playedAt 被重複格式化兩次。
 */
function formatPlayedAt(
	playedAt: string,
	formatter: Intl.DateTimeFormat,
): { date: string; time: string } {
	const parts = formatter.formatToParts(new Date(playedAt));
	const get = (type: Intl.DateTimeFormatPartTypes): string =>
		parts.find((part) => part.type === type)?.value ?? "";
	return {
		date: `${get("year")}-${get("month")}-${get("day")}`,
		time: `${get("hour")}:${get("minute")}:${get("second")}`,
	};
}

/**
 * 雙打組成標示：單打分支型別上根本沒有 doublesComposition 欄位，該欄輸出空字串
 * （spec 明文：單打時該欄為空）。以 entry.format === "doubles" 判斷讓 discriminated
 * union 在此分支內把 entry 收窄為雙打分支，不需要 `as any` 繞過。
 */
function doublesCompositionLabel(entry: MatchHistoryEntry, vocabulary: CsvVocabulary): string {
	if (entry.format === "doubles") {
		return vocabulary.cells.doublesComposition[entry.doublesComposition];
	}
	return "";
}

/**
 * 單一列組裝時共用的上下文：playedAtParts 在 historyToCsv 的 row 迴圈內每列只算一次，
 * 「日期」「時間」兩欄共用同一份結果，不必各自重算（避免每列被格式化兩次）。
 */
interface HistoryRowContext {
	entry: MatchHistoryEntry;
	playedAtParts: { date: string; time: string };
	vocabulary: CsvVocabulary;
}

/**
 * 11 個欄位的取值函式：欄位順序與標題文字都來自 csv-vocabulary.ts
 * （HISTORY_CSV_HEADER_KEYS、historyHeaders），標題列與資料列由同一份鍵順序衍生，
 * 避免兩處各自維護順序而漂移。
 *
 * 球員姓名與賽前／賽後分數一律取自歷史紀錄本身的快照欄位（players[].name／
 * ratingBefore／ratingAfter），SHALL NOT 以 id 回查目前名單——歷史被設計成自足快照，
 * 正是為了讓球員被刪除或改名後仍能完整呈現。
 *
 * 賽前／賽後分數欄的球員順序為「先第一隊全員、再第二隊全員」，與第 6／7 欄的球員順序
 * 一致。
 */
const HISTORY_CSV_VALUE_GETTERS: Record<HistoryCsvHeaderKey, (context: HistoryRowContext) => string> = {
	date: ({ playedAtParts }) => playedAtParts.date,
	time: ({ playedAtParts }) => playedAtParts.time,
	format: ({ entry, vocabulary }) => vocabulary.cells.format[entry.format],
	doublesComposition: ({ entry, vocabulary }) => doublesCompositionLabel(entry, vocabulary),
	court: ({ entry }) => String(entry.courtNumber),
	teamAPlayers: ({ entry, vocabulary }) =>
		entry.teamA.players.map((player) => player.name).join(vocabulary.multiValueSeparator),
	teamBPlayers: ({ entry, vocabulary }) =>
		entry.teamB.players.map((player) => player.name).join(vocabulary.multiValueSeparator),
	score: ({ entry, vocabulary }) => `${entry.scoreA}${vocabulary.scoreSeparator}${entry.scoreB}`,
	// 三分支窮舉 winner 的全部合法值：teamA／teamB 各自輸出對應隊名，"draw" MUST 輸出
	// 平手標籤，SHALL NOT 用二元判斷把 "draw" 靜默誤判為任一隊獲勝。
	winner: ({ entry, vocabulary }) => {
		if (entry.winner === "teamA") {
			return vocabulary.cells.teams[0];
		}
		if (entry.winner === "teamB") {
			return vocabulary.cells.teams[1];
		}
		return vocabulary.cells.draw;
	},
	// 賽前／賽後分數的球員順序 MUST 與「第一隊球員」「第二隊球員」欄一致
	// （先 teamA 全員、後 teamB 全員），欄位對應錯位是最容易發生也最難目視發現的錯。
	ratingBefore: ({ entry, vocabulary }) =>
		[...entry.teamA.players, ...entry.teamB.players]
			.map((player) => player.ratingBefore.toFixed(RATING_DECIMAL_PLACES))
			.join(vocabulary.multiValueSeparator),
	ratingAfter: ({ entry, vocabulary }) =>
		[...entry.teamA.players, ...entry.teamB.players]
			.map((player) => player.ratingAfter.toFixed(RATING_DECIMAL_PLACES))
			.join(vocabulary.multiValueSeparator),
};

export interface HistoryToCsvOptions {
	/**
	 * 標題列、對戰方式、雙打組成、勝方與分隔符使用的語系。必填：漏傳時英文介面會默默
	 * 匯出中文檔，所以不給預設值。日期、時間與 BOM 兩語系相同。
	 */
	locale: Locale;
	/**
	 * 日期／時間欄換算用的時區（IANA 名稱，例如 "Asia/Taipei"）。預設取
	 * `Intl.DateTimeFormat().resolvedOptions().timeZone`（執行裝置的本地時區），
	 * 與 HistoryRecordCard.tsx 的畫面顯示對齊。
	 */
	timeZone?: string;
}

/**
 * 依注入的 exportedAt 產生匯出檔名。比照 backup.ts 的 backupFileName——
 * SHALL NOT 內部呼叫 new Date()，內部產生會使回傳值每次不同，測試只能寬鬆斷言
 * 而失去驗證力。HistoryCsvSection.tsx 原本把這段邏輯內聯在元件裡，與 backup.ts
 * 已建立且有測試的作法各做一套，故下沉到本模組。
 */
export function historyCsvFileName(exportedAt: string): string {
	const date = exportedAt.slice(0, 10);
	return `matchmaker-history-${date}.csv`;
}

/**
 * 把歷史賽果轉為 CSV 文字。標題列固定在前；歷史為空時仍輸出只有標題列的 CSV
 * （spec「歷史為空時仍輸出標題列」）。序列化（BOM、跳脫、換行）一律委派 csv.ts 的
 * toCsv，本函式只負責欄位對應。
 */
export function historyToCsv(
	entries: readonly MatchHistoryEntry[],
	options: HistoryToCsvOptions,
): string {
	const vocabulary = CSV_VOCABULARY[options.locale];
	const timeZone = options.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
	const formatter = createPlayedAtFormatter(timeZone);
	const rows: string[][] = [
		HISTORY_CSV_HEADER_KEYS.map((key) => vocabulary.historyHeaders[key]),
		...entries.map((entry) => {
			const context: HistoryRowContext = {
				entry,
				playedAtParts: formatPlayedAt(entry.playedAt, formatter),
				vocabulary,
			};
			return HISTORY_CSV_HEADER_KEYS.map((key) => HISTORY_CSV_VALUE_GETTERS[key](context));
		}),
	];
	return toCsv(rows);
}
