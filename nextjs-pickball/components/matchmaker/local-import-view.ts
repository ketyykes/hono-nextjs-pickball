// components/matchmaker/local-import-view.ts
// 「匯入本機資料到雲端」與「雲端 JSON 匯入」共用的畫面文案與結果轉換。
// 兩個入口的結果文案必須逐字相同（data-transfer delta spec），集中在這一處才不會各寫一份而漂移；
// 本檔不匯入 next-intl，只回傳 matchmakerData 的 key＋參數，由元件翻譯。
import type { MessageDescriptor } from "@/i18n/message-descriptor";
import type zhTW from "@/messages/zh-TW.json";
import type { AppendImportOutcome, LocalImportOutcome, LocalImportSummary } from "@/lib/sync/local-import";
import { REMOTE_TRANSFER_DESCRIPTORS } from "@/lib/matchmaker/remote-transfer";
import type { RemoteTransferKey } from "@/lib/matchmaker/remote-transfer";
import { MATCHMAKER_ROUTE } from "@/lib/matchmaker/section-nav";

type MatchmakerData = (typeof zhTW)["matchmakerData"];

/** 本檔回傳的 descriptor 可用的 key：matchmakerData 底下與匯入、附加相關的葉節點。 */
export type LocalImportKey =
	| RemoteTransferKey
	| `localImport.${keyof MatchmakerData["localImport"]}`
	| Extract<keyof MatchmakerData, `append${string}`>
	| "jsonCloudImportHint";

export type LocalImportDescriptor = MessageDescriptor<LocalImportKey>;

export const LOCAL_IMPORT_MESSAGES = {
	empty: { key: "localImport.empty" },
	oversize: { key: "localImport.oversize" },
	hint: { key: "localImport.hint" },
	cloudNotEmpty: { key: "localImport.cloudNotEmpty" },
	failed: { key: "localImport.failed" },
	tooLarge: { key: "localImport.tooLarge" },
	scoreboardSkipped: { key: "localImport.scoreboardSkipped" },
	// 雲端 JSON 匯入的說明：與本機覆寫式還原的差異（不寫入本機、已有資料時改為附加）要在選檔前讓使用者看到
	jsonCloudImportHint: { key: "jsonCloudImportHint" },
	appendNothing: { key: "appendNothing" },
	appendNoNewPlayers: { key: "appendNoNewPlayers" },
	appendPreviewFailed: { key: "appendPreviewFailed" },
} as const satisfies Record<string, LocalImportDescriptor>;

export const APPEND_ACTION_LABEL = { key: "appendAction" } as const satisfies LocalImportDescriptor;
export const APPEND_CANCEL_LABEL = { key: "appendCancel" } as const satisfies LocalImportDescriptor;
export const APPEND_NAME_CHECK_HINT = { key: "appendNameCheckHint" } as const satisfies LocalImportDescriptor;
export const APPEND_RULES: readonly LocalImportDescriptor[] = [
	{ key: "appendRuleSamePerson" },
	{ key: "appendRuleDuplicateHistory" },
	{ key: "appendRuleUnfinishedRound" },
	{ key: "appendRuleRatingUnchanged" },
];

/** 資料頁匯入區塊的錨點；參賽者頁的提示連結以它定位。 */
export const LOCAL_IMPORT_ANCHOR_ID = "local-import";
export const LOCAL_IMPORT_HREF = `${MATCHMAKER_ROUTE}/data#${LOCAL_IMPORT_ANCHOR_ID}`;

export interface ImportResultView {
	readonly tone: "success" | "error";
	readonly text: LocalImportDescriptor;
	/** 成功但有部分未匯入時的補充說明（例如雲端已有獨立計分板）。 */
	readonly note?: LocalImportDescriptor;
}

/** 本機資料的筆數摘要，匯入前顯示給使用者確認。 */
export function describeLocalSummary(summary: LocalImportSummary): LocalImportDescriptor {
	return {
		key: "localImport.summary",
		params: {
			players: summary.players,
			history: summary.history,
			rounds: summary.round ? 1 : 0,
			slots: summary.slots,
			standalone: summary.scoreboardCurrent ? 1 : 0,
		},
	};
}

/** 把匯入結果轉成畫面文案；是否刷新 session 由呼叫端依 outcome.kind 決定，這裡不碰。 */
export function describeImportOutcome(outcome: LocalImportOutcome): ImportResultView {
	if (outcome.kind === "imported") {
		const { players, round, slots, history, scoreboardCurrent } = outcome.imported;
		// current 直接傳核心的列舉值，由翻譯檔的 select 決定句尾是否加獨立計分板
		const text: LocalImportDescriptor = {
			key: "localImport.imported",
			params: { players, history, rounds: round ? 1 : 0, slots, current: scoreboardCurrent },
		};
		if (scoreboardCurrent === "skipped") {
			return { tone: "success", text, note: LOCAL_IMPORT_MESSAGES.scoreboardSkipped };
		}
		return { tone: "success", text };
	}
	if (outcome.kind === "cloud-not-empty") {
		return { tone: "error", text: LOCAL_IMPORT_MESSAGES.cloudNotEmpty };
	}
	if (outcome.kind === "unauthorized") {
		return { tone: "error", text: REMOTE_TRANSFER_DESCRIPTORS.unauthorized };
	}
	if (outcome.kind === "too-large") {
		return { tone: "error", text: LOCAL_IMPORT_MESSAGES.tooLarge };
	}
	return { tone: "error", text: LOCAL_IMPORT_MESSAGES.failed };
}

/** 附加確認開頭：N、M 是備份的筆數（去重前），不是實際會新增的數量。 */
export function describeAppendPreview(players: number, history: number): LocalImportDescriptor {
	return { key: "appendPreview", params: { players, history } };
}

export function describeAppendNewPlayers(count: number): LocalImportDescriptor {
	return { key: "appendNewPlayers", params: { count } };
}

export function describeAppendMatchedPlayers(count: number): LocalImportDescriptor {
	return { key: "appendMatchedPlayers", params: { count } };
}

/** 把附加結果轉成畫面文案；是否刷新 session 由呼叫端依 outcome.kind 決定。 */
export function describeAppendOutcome(outcome: AppendImportOutcome): ImportResultView {
	if (outcome.kind === "appended") {
		const { players, history } = outcome.appended;
		const text: LocalImportDescriptor = {
			key: "appendDone",
			params: { players: players.added, history: history.added },
		};
		// 略過說明依種類各自成句，不以字串拼接
		if (players.skipped > 0 && history.skipped > 0) {
			return {
				tone: "success",
				text,
				note: { key: "appendSkippedBoth", params: { players: players.skipped, history: history.skipped } },
			};
		}
		if (players.skipped > 0) {
			return { tone: "success", text, note: { key: "appendSkippedPlayers", params: { players: players.skipped } } };
		}
		if (history.skipped > 0) {
			return { tone: "success", text, note: { key: "appendSkippedHistory", params: { history: history.skipped } } };
		}
		return { tone: "success", text };
	}
	if (outcome.kind === "unauthorized") {
		return { tone: "error", text: REMOTE_TRANSFER_DESCRIPTORS.unauthorized };
	}
	if (outcome.kind === "too-large") {
		return { tone: "error", text: LOCAL_IMPORT_MESSAGES.tooLarge };
	}
	return { tone: "error", text: LOCAL_IMPORT_MESSAGES.failed };
}
