// 只供測試使用：包裝正式的名單 CSV 解析，把逐列錯誤原因以 zh-TW 翻成字串，
// 讓既有測試維持以中文比對；翻譯值一律讀自 messages/zh-TW.json。
import { createTranslator } from "next-intl";
import zhTW from "@/messages/zh-TW.json";
import {
	applyRosterImport as applyRosterImportImpl,
	parseRosterCsv as parseRosterCsvImpl,
} from "@/lib/matchmaker/roster-csv";
import type {
	ApplyRosterImportContext,
	ParseRosterCsvResult,
	RosterCsvRow,
} from "@/lib/matchmaker/roster-csv";
import type { Player } from "@pickball/core/matchmaker/types";

export { ROSTER_CSV_HEADERS } from "@/tests/zh-text/csv-vocabulary";

const translate = createTranslator({
	locale: "zh-TW",
	messages: zhTW,
	namespace: "matchmakerData",
});

interface TranslatedRowError {
	readonly row: number;
	readonly column: string;
	readonly reason: string;
}

export type TranslatedParseResult =
	| { readonly ok: true; readonly rows: RosterCsvRow[]; readonly errors: TranslatedRowError[] }
	| Extract<ParseRosterCsvResult, { ok: false }>;

// 包裝後的結果交給 applyRosterImport 時，要取回正式實作需要的原始解析結果。
const originals = new WeakMap<object, Extract<ParseRosterCsvResult, { ok: true }>>();

export function parseRosterCsv(text: string): TranslatedParseResult {
	const result = parseRosterCsvImpl(text);
	if (!result.ok) {
		return result;
	}
	const wrapped: TranslatedParseResult = {
		ok: true,
		rows: result.rows,
		errors: result.errors.map((error) => ({
			row: error.row,
			column: error.column,
			reason: translate(error.reason.key, error.reason.params),
		})),
	};
	originals.set(wrapped, result);
	return wrapped;
}

export function applyRosterImport(
	roster: readonly Player[],
	parsed: Extract<TranslatedParseResult, { ok: true }>,
	context: ApplyRosterImportContext,
): Player[] {
	const original = originals.get(parsed);
	if (original === undefined) {
		throw new Error("applyRosterImport 的 parsed 必須來自本檔的 parseRosterCsv");
	}
	return applyRosterImportImpl(roster, original, context);
}
