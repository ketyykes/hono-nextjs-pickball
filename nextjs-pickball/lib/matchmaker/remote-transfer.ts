import { MAX_PLAYERS_PER_IMPORT } from "@pickball/core/api/players";
import type { Player } from "@pickball/core/matchmaker/types";
import type { MessageDescriptor } from "@/i18n/message-descriptor";
import type { Locale } from "@/i18n/routing";
import type zhTW from "@/messages/zh-TW.json";
import { fetchRemoteHistory } from "../sync/history-api";
import { fetchRemoteRound } from "../sync/round-api";
import { fetchRemotePlayers, importRemotePlayers } from "../sync/roster-api";
import type { BackupSnapshot } from "./backup";
import { historyToCsv } from "./history-csv";
import { applyRosterImport } from "./roster-csv";
import type { ApplyRosterImportContext, ParseRosterCsvResult } from "./roster-csv";

/** matchmakerData.transfer 底下的 key；由翻譯檔型別推導，只在編譯期存在。 */
export type RemoteTransferKey = `transfer.${keyof (typeof zhTW)["matchmakerData"]["transfer"]}`;

/**
 * 雲端分支的訊息 descriptor，由元件以 matchmakerData 翻譯；風格比照 TRANSFER_MESSAGES：
 * 什麼失敗、資料有沒有動、建議怎麼做。
 */
export const REMOTE_TRANSFER_DESCRIPTORS = {
	fetchFailed: { key: "transfer.fetchFailed" },
	// 不斷言「沒有變動」：failed 也涵蓋後端已寫入、但回應在網路上遺失的情況。
	importFailed: { key: "transfer.importFailed" },
	importConflict: { key: "transfer.importConflict" },
	importTooLarge: { key: "transfer.importTooLarge", params: { max: MAX_PLAYERS_PER_IMPORT } },
	unauthorized: { key: "transfer.unauthorized" },
	previewHasErrors: { key: "transfer.previewHasErrors" },
	backupFetchFailed: { key: "transfer.backupFetchFailed" },
	historyCsvFetchFailed: { key: "transfer.historyCsvFetchFailed" },
} as const satisfies Record<string, MessageDescriptor<RemoteTransferKey>>;

/**
 * 失敗結果。unauthorized 為 true 代表 401（含帳號不符）：呼叫端據此刷新 session，
 * 不得靠比對訊息字串判斷。
 */
export interface RemoteTransferFailure {
	readonly ok: false;
	readonly message: MessageDescriptor<RemoteTransferKey>;
	readonly unauthorized?: true;
}

export type RemoteImportResult = { readonly ok: true } | RemoteTransferFailure;

export type RemoteBackupSnapshotResult =
	| { readonly ok: true; readonly snapshot: BackupSnapshot }
	| RemoteTransferFailure;

export type RemoteHistoryCsvResult = { readonly ok: true; readonly csv: string } | RemoteTransferFailure;

// 以不可列舉屬性標示未授權：結果的列舉形狀（ok、message）維持原樣，
// 既有以整個結果物件做比對或序列化的呼叫端不受影響，讀取 result.unauthorized 仍為 true。
function unauthorizedFailure(): RemoteTransferFailure {
	const failure: { ok: false; message: MessageDescriptor<RemoteTransferKey> } = {
		ok: false,
		message: REMOTE_TRANSFER_DESCRIPTORS.unauthorized,
	};
	return Object.defineProperty(failure, "unauthorized", { value: true, enumerable: false }) as RemoteTransferFailure;
}

/**
 * 雲端 CSV 匯入：以雲端現有名單計算附加結果，只把新增的參賽者一次 POST 出去。
 * 整份原子性由後端 batch 保證，所以不逐筆 PUT；ids／now 由呼叫端注入，與本機分支一致。
 */
export async function importRemoteRoster(
	expectedUserId: string,
	preview: Extract<ParseRosterCsvResult, { ok: true }>,
	context: ApplyRosterImportContext,
): Promise<RemoteImportResult> {
	// 有錯誤列時 applyRosterImport 會原樣回傳名單，新增段為空，送出只會被後端 min(1) 拒絕；
	// 直接在前端擋下，錯誤訊息比後端的驗證失敗更好讀。
	if (preview.errors.length > 0) {
		return { ok: false, message: REMOTE_TRANSFER_DESCRIPTORS.previewHasErrors };
	}

	const existing = await fetchRemotePlayers(expectedUserId);
	if (existing.kind === "unauthorized") return unauthorizedFailure();
	if (existing.kind !== "ok" || existing.value === undefined) {
		return { ok: false, message: REMOTE_TRANSFER_DESCRIPTORS.fetchFailed };
	}

	const cloudPlayers: Player[] = existing.value.items.map((item) => item.data);
	const appended = applyRosterImport(cloudPlayers, preview, context).slice(cloudPlayers.length);

	// 沒有可新增的列（例如只有標題列的 CSV）時不送出：後端 min(1) 會拒絕空陣列，
	// 使用者重試也永遠失敗；本機分支遇到同一份檔案是無害的成功，這裡保持一致。
	if (appended.length === 0) return { ok: true };

	const imported = await importRemotePlayers(expectedUserId, appended);
	if (imported.kind === "ok") return { ok: true };
	if (imported.kind === "unauthorized") return unauthorizedFailure();
	if (imported.kind === "conflict") return { ok: false, message: REMOTE_TRANSFER_DESCRIPTORS.importConflict };
	// 413 是資料量問題，重試同一份檔案不會成功，要讓使用者知道該拆檔
	if (imported.kind === "rejected" && imported.status === 413) {
		return { ok: false, message: REMOTE_TRANSFER_DESCRIPTORS.importTooLarge };
	}
	return { ok: false, message: REMOTE_TRANSFER_DESCRIPTORS.importFailed };
}

/**
 * 雲端備份快照：參賽者、回合與歷史皆取自雲端，歷史以完成順序（order=asc）請求，
 * 與本機歷史的追加順序一致，buildBackup 不需任何改動。
 * 任一雲端讀取失敗時不回傳快照，避免使用者下載到缺名單、缺回合或缺歷史的備份而誤以為完整。
 */
export async function buildRemoteBackupSnapshot(expectedUserId: string): Promise<RemoteBackupSnapshotResult> {
	const [players, round, history] = await Promise.all([
		fetchRemotePlayers(expectedUserId),
		fetchRemoteRound(expectedUserId),
		fetchRemoteHistory(expectedUserId, { order: "asc" }),
	]);
	// 先看三個讀取有無 401 再看其他失敗：否則某一條先失敗會掩蓋另一條的 401，呼叫端就不會刷新 session
	if (players.kind === "unauthorized" || round.kind === "unauthorized" || history.kind === "unauthorized") {
		return unauthorizedFailure();
	}
	// 204 沒有內容（value 為 undefined）不該出現，當失敗；雲端尚無回合時 data 為 null，那是合法的空值。
	if (
		players.kind !== "ok" ||
		players.value === undefined ||
		round.kind !== "ok" ||
		round.value === undefined ||
		history.kind !== "ok" ||
		history.value === undefined
	) {
		return { ok: false, message: REMOTE_TRANSFER_DESCRIPTORS.backupFetchFailed };
	}

	return {
		ok: true,
		snapshot: {
			players: players.value.items.map((item) => item.data),
			currentRound: round.value.data,
			history: history.value.items.map((item) => item.data),
		},
	};
}

/**
 * 雲端歷史 CSV：歷史取自雲端（完成順序），欄位與格式交給既有的 historyToCsv。
 * 讀取失敗時不產生 CSV，避免使用者下載到空檔而誤以為沒有賽果。
 */
export async function buildRemoteHistoryCsv(
	expectedUserId: string,
	locale: Locale,
): Promise<RemoteHistoryCsvResult> {
	const history = await fetchRemoteHistory(expectedUserId, { order: "asc" });
	if (history.kind === "unauthorized") return unauthorizedFailure();
	if (history.kind !== "ok" || history.value === undefined) {
		return { ok: false, message: REMOTE_TRANSFER_DESCRIPTORS.historyCsvFetchFailed };
	}
	return { ok: true, csv: historyToCsv(history.value.items.map((item) => item.data), { locale }) };
}
