import { LIVE_BOARD_TOKEN_PATTERN } from "@pickball/core/api/live-board";

// 分享碼放在 fragment：fragment 不會送到伺服器、不進 Referer 與 Worker log。

/** 組出看板網址；path 由呼叫端以 getPathname 取得（含語系前綴），本模組不碰 next-intl。 */
export function liveBoardUrl(origin: string, path: string, token: string): string {
	return `${origin}${path}#${token}`;
}

/** 由 location.hash 解析分享碼；沒有或格式不符一律回 null（呼叫端不發請求）。 */
export function parseShareToken(hash: string): string | null {
	if (!hash.startsWith("#")) return null;
	const candidate = hash.slice(1);
	return LIVE_BOARD_TOKEN_PATTERN.test(candidate) ? candidate : null;
}
