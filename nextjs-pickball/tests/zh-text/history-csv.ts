// 只供測試使用：把 historyToCsv 綁定在 zh-TW，讓既有的中文輸出測試維持原樣。
import { historyToCsv as historyToCsvWithLocale } from "@/lib/matchmaker/history-csv";
import type { HistoryToCsvOptions } from "@/lib/matchmaker/history-csv";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";

export function historyToCsv(
	entries: readonly MatchHistoryEntry[],
	options: Omit<HistoryToCsvOptions, "locale"> = {},
): string {
	return historyToCsvWithLocale(entries, { ...options, locale: "zh-TW" });
}
