// 伺服器只存分享碼的雜湊，建立之後就無法取回；主持人重新整理對戰頁後要能重顯連結，
// 只能由建立它的分頁暫存。用 sessionStorage 而不是 localStorage：
// 分頁關閉即消失，不跨分頁，共用電腦上分享碼不會久留。
export const LIVE_SHARE_CACHE_KEY = "matchmaker:live-share:v1";

export interface LiveShareCacheEntry {
	userId: string;
	token: string;
	createdAt: string;
	expiresAt: string;
}

function isEntry(value: unknown): value is LiveShareCacheEntry {
	if (typeof value !== "object" || value === null) return false;
	const entry = value as Record<string, unknown>;
	return (
		typeof entry.userId === "string" &&
		typeof entry.token === "string" &&
		typeof entry.createdAt === "string" &&
		typeof entry.expiresAt === "string"
	);
}

export function writeLiveShareCache(entry: LiveShareCacheEntry): void {
	try {
		sessionStorage.setItem(LIVE_SHARE_CACHE_KEY, JSON.stringify(entry));
	} catch {
		// 無痕模式或儲存空間被禁用時只是少了重顯功能，不影響分享本身
	}
}

/**
 * 只有帳號與建立時間都和伺服器回報的分享相符才取回：
 * 換了帳號或被另一個分頁重新產生過，暫存裡的分享碼就已經不是現行有效的那一個。
 */
export function readLiveShareCache(
	userId: string,
	createdAt: string,
): { token: string; expiresAt: string } | null {
	try {
		const raw = sessionStorage.getItem(LIVE_SHARE_CACHE_KEY);
		if (raw === null) return null;
		const parsed: unknown = JSON.parse(raw);
		if (!isEntry(parsed)) return null;
		if (parsed.userId !== userId || parsed.createdAt !== createdAt) return null;
		return { token: parsed.token, expiresAt: parsed.expiresAt };
	} catch {
		return null;
	}
}

export function clearLiveShareCache(): void {
	try {
		sessionStorage.removeItem(LIVE_SHARE_CACHE_KEY);
	} catch {
		// 同 writeLiveShareCache
	}
}
