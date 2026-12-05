// 只供測試使用：包裝雲端轉移的正式實作，把失敗訊息 descriptor 以 zh-TW 翻成字串，
// 讓既有測試維持以中文比對；翻譯值一律讀自 messages/zh-TW.json，不在此另寫中文。
import { createTranslator } from "next-intl";
import zhTW from "@/messages/zh-TW.json";
import {
	REMOTE_TRANSFER_DESCRIPTORS,
	buildRemoteBackupSnapshot as buildRemoteBackupSnapshotImpl,
	buildRemoteHistoryCsv as buildRemoteHistoryCsvImpl,
	importRemoteRoster as importRemoteRosterImpl,
} from "@/lib/matchmaker/remote-transfer";
import type { RemoteTransferFailure } from "@/lib/matchmaker/remote-transfer";
import type { MessageDescriptor } from "@/i18n/message-descriptor";

const translate = createTranslator({
	locale: "zh-TW",
	messages: zhTW,
	namespace: "matchmakerData",
});

function translateDescriptor(descriptor: MessageDescriptor): string {
	// createTranslator 的 key 型別是翻譯檔的葉節點聯集，descriptor 的 key 在此已由正式實作限定
	return (translate as (key: string, params?: MessageDescriptor["params"]) => string)(
		descriptor.key,
		descriptor.params,
	);
}

type WithStringMessage<T> = T extends { readonly ok: false }
	? Omit<T, "message"> & { readonly message: string }
	: T;

// unauthorized 在正式實作是不可列舉屬性，包裝後必須保留，否則呼叫端讀不到、既有斷言才抓得到遺失。
function translateFailure<T extends { readonly ok: boolean }>(result: T): WithStringMessage<T> {
	if (result.ok) {
		return result as WithStringMessage<T>;
	}
	const failure = result as unknown as RemoteTransferFailure;
	const translated: { ok: false; message: string } = {
		ok: false,
		message: translateDescriptor(failure.message),
	};
	if (failure.unauthorized === true) {
		Object.defineProperty(translated, "unauthorized", { value: true, enumerable: false });
	}
	return translated as unknown as WithStringMessage<T>;
}

export const REMOTE_TRANSFER_MESSAGES = {
	fetchFailed: translateDescriptor(REMOTE_TRANSFER_DESCRIPTORS.fetchFailed),
	importFailed: translateDescriptor(REMOTE_TRANSFER_DESCRIPTORS.importFailed),
	importConflict: translateDescriptor(REMOTE_TRANSFER_DESCRIPTORS.importConflict),
	importTooLarge: translateDescriptor(REMOTE_TRANSFER_DESCRIPTORS.importTooLarge),
	unauthorized: translateDescriptor(REMOTE_TRANSFER_DESCRIPTORS.unauthorized),
	previewHasErrors: translateDescriptor(REMOTE_TRANSFER_DESCRIPTORS.previewHasErrors),
	backupFetchFailed: translateDescriptor(REMOTE_TRANSFER_DESCRIPTORS.backupFetchFailed),
	historyCsvFetchFailed: translateDescriptor(REMOTE_TRANSFER_DESCRIPTORS.historyCsvFetchFailed),
} as const;

export async function importRemoteRoster(
	...args: Parameters<typeof importRemoteRosterImpl>
) {
	return translateFailure(await importRemoteRosterImpl(...args));
}

export async function buildRemoteBackupSnapshot(
	...args: Parameters<typeof buildRemoteBackupSnapshotImpl>
) {
	return translateFailure(await buildRemoteBackupSnapshotImpl(...args));
}

// 既有測試在中文語系下驗證雲端歷史 CSV，所以語系固定為 zh-TW。
export async function buildRemoteHistoryCsv(userId: string) {
	return translateFailure(await buildRemoteHistoryCsvImpl(userId, "zh-TW"));
}
