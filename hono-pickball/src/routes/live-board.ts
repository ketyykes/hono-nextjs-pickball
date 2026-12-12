import {
	LIVE_BOARD_READ_BODY_LIMIT_BYTES,
	LIVE_BOARD_TOKEN_PATTERN,
	LIVE_BOARD_UNAVAILABLE,
	type LiveBoardResponse,
} from "@pickball/core/api/live-board";
import { projectLiveBoard } from "@pickball/core/matchmaker/live-board";
import { type Context, Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { createMiddleware } from "hono/factory";
import { isAuthEnabled } from "../auth/local-auth";
import { getDb } from "../db/client";
import { readSharedBoard } from "../live-board/board-reader";
import { hashShareToken } from "../live-board/token";

type LiveBoardEnv = { Bindings: CloudflareBindings };

// 所有失敗原因（停用、body 不合法、分享不存在、已過期、已撤銷）都只經過這一個函式，
// 狀態碼與 body 才不會因原因不同而有差異，讓外人無法分辨一組分享碼為何無效。
function unavailable(c: Context<LiveBoardEnv>) {
	return c.json({ error: LIVE_BOARD_UNAVAILABLE }, 404);
}

// 在 next 之後才加標頭：成功、統一 404 與 onError 的 500 都會經過，分享的內容不得被快取或索引，
// 也不得因為看板頁的外連而把網址送給第三方。
const privateResponseHeaders = createMiddleware<LiveBoardEnv>(async (c, next) => {
	await next();
	c.header("Cache-Control", "no-store");
	c.header("X-Robots-Tag", "noindex");
	c.header("Referrer-Policy", "no-referrer");
});

// 從請求內容取出格式合法的分享碼；任何失敗一律回 null，不區分原因。
async function readToken(c: Context<LiveBoardEnv>): Promise<string | null> {
	let parsed: unknown;
	try {
		parsed = JSON.parse(await c.req.text());
	} catch {
		return null;
	}
	const token = typeof parsed === "object" && parsed !== null ? (parsed as { token?: unknown }).token : undefined;
	return typeof token === "string" && LIVE_BOARD_TOKEN_PATTERN.test(token) ? token : null;
}

/**
 * 公開看板端點：不需登入的唯一資料路由。
 * 不經登入閘門、不讀 cookie、不建立 auth 實例：看板每 10 秒被許多裝置輪詢，
 * 建立 auth 的 CPU 在這裡是白花的；授權完全由分享碼的雜湊比對決定。
 */
export const liveBoardRoutes = new Hono<LiveBoardEnv>()
	.use("*", privateResponseHeaders)
	// 只記錯誤本身，不記請求：body 內含分享碼，不得進 log。
	.onError((err, c) => {
		console.error(err);
		return c.text("Internal Server Error", 500);
	})
	.post(
		"/",
		// auth 停用時公開端點同樣不可用，且不碰 D1（本機沒有 DB binding 時 getDb 會拋錯）
		async (c, next) => (isAuthEnabled(c.env) ? next() : unavailable(c)),
		bodyLimit({ maxSize: LIVE_BOARD_READ_BODY_LIMIT_BYTES, onError: unavailable }),
		async (c) => {
			const token = await readToken(c);
			if (token === null) {
				return unavailable(c);
			}
			const data = await readSharedBoard(getDb(c.env), await hashShareToken(token), new Date());
			if (data === null) {
				return unavailable(c);
			}
			const body: LiveBoardResponse = {
				board: projectLiveBoard({ players: data.players, round: data.round, expiresAt: data.expiresAt }),
			};
			return c.json(body);
		},
	);
