import { LiveBoardResponseSchema, type LiveBoard } from "@pickball/core/api/live-board";

const LIVE_BOARD_PATH = "/api/live-board";

/** unavailable 表示連結已失效（404）；其餘一切問題都歸為 failed，由輪詢器退避重試。 */
export type LiveBoardReadResult =
	| { kind: "ok"; board: LiveBoard }
	| { kind: "unavailable" }
	| { kind: "failed" };

const FAILED: LiveBoardReadResult = { kind: "failed" };

// 公開端點：不帶 cookie、不帶預期帳號標頭（看板與主持人的登入狀態無關），
// 所以不走 requestJson。分享碼放 body，不進 URL 與 log。永不 throw。
export async function fetchLiveBoard(token: string): Promise<LiveBoardReadResult> {
	try {
		const response = await fetch(LIVE_BOARD_PATH, {
			method: "POST",
			credentials: "omit",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ token }),
		});
		if (response.status === 404) return { kind: "unavailable" };
		if (!response.ok) return FAILED;

		// strict schema：回應多出任何欄位都視為失敗，不把未知資料交給畫面
		const parsed = LiveBoardResponseSchema.safeParse(await response.json());
		if (!parsed.success) return FAILED;
		return { kind: "ok", board: parsed.data.board };
	} catch {
		return FAILED;
	}
}
