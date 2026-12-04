// 雲端 hook 對外回報的同步狀態與其翻譯 key；文案在 messages/*.json，是 E2E 與使用者的共同契約，不可隨意改字。
import type zhTW from "@/messages/zh-TW.json";

export type SyncStatus =
	| "local"
	| "loading"
	| "synced"
	| "saving"
	| "retrying"
	| "conflict"
	| "load-failed"
	| "rejected";

/**
 * 畫面上的資料狀態：SyncStatus 加上 pending（資料來源尚未確定：儲存模式未定，或本機資料尚未讀入）
 * 與 unavailable（有上次登入提示但 session 無法確認，需使用者選擇是否先用本機資料）。
 * 兩者只描述顯示狀態，雲端 hook 不會回報；與儲存模式、計分板綁定狀態的 pending 型別各自獨立。
 */
export type DataStatus = SyncStatus | "pending" | "unavailable";

/** 本模組可能回傳的翻譯 key（限定在 sync namespace 內）。 */
export type SyncMessageKey = keyof (typeof zhTW)["sync"];

/** 只有需要使用者注意的狀態才有 key；null 表示不顯示提示。文案由元件層以 useTranslations("sync") 取得。 */
const STATUS_KEYS: Record<SyncStatus, SyncMessageKey | null> = {
	local: null,
	synced: null,
	saving: null,
	loading: "loading",
	retrying: "retrying",
	conflict: "conflict",
	"load-failed": "loadFailed",
	rejected: "rejected",
};

export function syncStatusMessageKey(status: SyncStatus): SyncMessageKey | null {
	return STATUS_KEYS[status];
}

/** pending、unavailable、loading、load-failed 時沒有可信的資料，頁面以提示取代主要內容。 */
export function isContentBlocked(status: DataStatus): boolean {
	return (
		status === "pending" ||
		status === "unavailable" ||
		status === "loading" ||
		status === "load-failed"
	);
}

/** 本機模式的顯示狀態：本機資料讀入前為 pending，讀入後為 local。 */
export function localDataStatus(hydrated: boolean): DataStatus {
	if (!hydrated) {
		return "pending";
	}
	return "local";
}
