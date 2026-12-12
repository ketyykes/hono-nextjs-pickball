import { z } from "zod";
import {
	LiveShareCreateResponseSchema,
	LiveShareGetResponseSchema,
} from "@pickball/core/api/live-board";
import { requestJson } from "@/lib/sync/api-client";

// 主持人端的三個分享端點，沿用使用者資料 API 的唯一 fetch 入口：
// 帶預期帳號標頭，回應分類成固定結果且永不 throw。
const LIVE_SHARE_PATH = "/api/matchmaker/live-share";

export function fetchLiveShare(expectedUserId: string) {
	return requestJson("GET", LIVE_SHARE_PATH, { schema: LiveShareGetResponseSchema, expectedUserId });
}

/** 建立或取代分享；分享碼只會出現在這個回應。 */
export function createLiveShare(expectedUserId: string) {
	return requestJson("POST", LIVE_SHARE_PATH, { schema: LiveShareCreateResponseSchema, expectedUserId });
}

/** 撤銷分享；沒有分享時伺服器同樣回 204。 */
export function revokeLiveShare(expectedUserId: string) {
	// 204 沒有 body，requestJson 不會解析，schema 只是型別需要
	return requestJson("DELETE", LIVE_SHARE_PATH, { schema: z.undefined(), expectedUserId });
}
