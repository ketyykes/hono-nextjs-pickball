// 只供測試使用：以與舊匯出同名的方式提供中文比對值，值一律讀自 messages/zh-TW.json。
import zhTW from "@/messages/zh-TW.json";
import { syncStatusMessageKey, type SyncStatus } from "@/lib/sync/sync-status";

export function syncStatusMessage(status: SyncStatus): string | null {
	const key = syncStatusMessageKey(status);
	if (key === null) {
		return null;
	}
	return zhTW.sync[key];
}

export const DATA_PENDING_MESSAGE = zhTW.sync.dataPending;
export const LOCAL_FALLBACK_ACTION_LABEL = zhTW.sync.localFallbackAction;
export const LOCAL_FALLBACK_NOTICE = zhTW.localFallback.notice;
