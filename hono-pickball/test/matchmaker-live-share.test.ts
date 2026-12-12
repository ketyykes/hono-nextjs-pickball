import { env } from "cloudflare:workers";
import { API_ERROR_CODES } from "@pickball/core/api/errors";
import {
	LIVE_SHARE_TTL_MS,
	LiveShareCreateResponseSchema,
	LiveShareGetResponseSchema,
} from "@pickball/core/api/live-board";
import { describe, expect, it } from "vitest";
import app from "../src/index";
import { appRequestInit, request, rowsOf, seedAndSignIn } from "./helpers/matchmaker-fixtures";
import { userIdOf } from "./helpers/session";

const SHARE_PATH = "/live-share";
const SHARE_METHODS = ["GET", "POST", "DELETE"] as const;

// 測試自行雜湊，不經被測模組，才能獨立驗證資料表存的是 SHA-256 小寫十六進位
async function sha256Hex(text: string): Promise<string> {
	const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
	return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function createShare(cookie: string) {
	const res = await request(cookie, "POST", SHARE_PATH);
	expect(res.status, "POST /live-share").toBe(200);
	return LiveShareCreateResponseSchema.parse(await res.json());
}

describe("/api/matchmaker/live-share 主持人的分享端點", () => {
	it("建立分享回傳 43 字元分享碼與 12 小時後的到期時間，資料表只存其雜湊", async () => {
		const email = "live-share-create@example.com";
		const cookie = await seedAndSignIn(email);
		const userId = await userIdOf(email);

		const share = await createShare(cookie);

		expect(share.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
		expect(Date.parse(share.expiresAt) - Date.parse(share.createdAt)).toBe(LIVE_SHARE_TTL_MS);
		const rows = await rowsOf("matchmaker_live_shares", userId);
		expect(rows).toHaveLength(1);
		expect(rows[0].token_hash).toBe(await sha256Hex(share.token));
		expect(Object.values(rows[0])).not.toContain(share.token);
		expect(rows[0].version).toBe(1);
		expect(rows[0].created_at).toBe(Date.parse(share.createdAt));
		expect(rows[0].expires_at).toBe(Date.parse(share.expiresAt));
	});

	it("重新建立分享取代原本的雜湊與到期時間，每位使用者仍只有一列", async () => {
		const email = "live-share-recreate@example.com";
		const cookie = await seedAndSignIn(email);
		const userId = await userIdOf(email);
		const first = await createShare(cookie);
		const [before] = await rowsOf("matchmaker_live_shares", userId);

		const second = await createShare(cookie);

		expect(second.token).not.toBe(first.token);
		const rows = await rowsOf("matchmaker_live_shares", userId);
		expect(rows).toHaveLength(1);
		expect(rows[0].token_hash).toBe(await sha256Hex(second.token));
		expect(rows[0].token_hash).not.toBe(before.token_hash);
		expect(rows[0].version).toBe((before.version as number) + 1);
		expect(rows[0].expires_at as number).toBeGreaterThanOrEqual(before.expires_at as number);
	});

	it("查詢分享在未建立、有效與過期時分別回 null、建立與到期時間、null", async () => {
		const email = "live-share-get@example.com";
		const cookie = await seedAndSignIn(email);
		const userId = await userIdOf(email);

		const empty = await request(cookie, "GET", SHARE_PATH);
		expect(empty.status, "未建立時 GET").toBe(200);
		const emptyBody = await empty.json();
		const created = await createShare(cookie);
		const active = await request(cookie, "GET", SHARE_PATH);
		expect(active.status, "有效時 GET").toBe(200);
		const activeBody = await active.json();
		await env.DB.prepare("UPDATE matchmaker_live_shares SET expires_at = ? WHERE user_id = ?")
			.bind(Date.now() - 1000, userId)
			.run();
		const expired = await request(cookie, "GET", SHARE_PATH);
		expect(expired.status, "過期時 GET").toBe(200);
		const expiredBody = await expired.json();

		expect(empty.status).toBe(200);
		expect(LiveShareGetResponseSchema.parse(emptyBody)).toEqual({ share: null });
		expect(active.status).toBe(200);
		expect(LiveShareGetResponseSchema.parse(activeBody)).toEqual({
			share: { createdAt: created.createdAt, expiresAt: created.expiresAt },
		});
		expect(expired.status).toBe(200);
		expect(LiveShareGetResponseSchema.parse(expiredBody)).toEqual({ share: null });
		for (const body of [emptyBody, activeBody, expiredBody]) {
			const text = JSON.stringify(body);
			expect(text).not.toContain("token");
			expect(text).not.toContain("tokenHash");
		}
	});

	it("撤銷分享刪除該列，重複撤銷仍回 204", async () => {
		const email = "live-share-revoke@example.com";
		const cookie = await seedAndSignIn(email);
		const userId = await userIdOf(email);
		await createShare(cookie);

		const first = await request(cookie, "DELETE", SHARE_PATH);
		const second = await request(cookie, "DELETE", SHARE_PATH);

		expect(first.status).toBe(204);
		expect(second.status).toBe(204);
		expect(await rowsOf("matchmaker_live_shares", userId)).toEqual([]);
	});

	it("auth 停用且無 DB binding 時三個分享端點皆回 404", async () => {
		const disabledEnv = { ...env, ENVIRONMENT: undefined, DB: undefined };

		for (const method of SHARE_METHODS) {
			const res = await app.request(
				`/api/matchmaker${SHARE_PATH}`,
				appRequestInit(undefined, { method }),
				disabledEnv,
			);

			expect(res.status, `${method} /live-share`).toBe(404);
		}
	});

	it("未登入呼叫三個分享端點皆回 401", async () => {
		for (const method of SHARE_METHODS) {
			const res = await request(undefined, method, SHARE_PATH);

			expect(res.status, `${method} /live-share`).toBe(401);
			expect(await res.json(), `${method} /live-share body`).toEqual({ error: API_ERROR_CODES.UNAUTHORIZED });
		}
	});

	it("B 的 cookie 讀不到也撤銷不了 A 的分享", async () => {
		const emailA = "live-share-isolation-a@example.com";
		const cookieA = await seedAndSignIn(emailA);
		const cookieB = await seedAndSignIn("live-share-isolation-b@example.com");
		const userIdA = await userIdOf(emailA);
		const created = await createShare(cookieA);
		const [before] = await rowsOf("matchmaker_live_shares", userIdA);

		const getB = await request(cookieB, "GET", SHARE_PATH);
		const deleteB = await request(cookieB, "DELETE", SHARE_PATH);
		const getA = await request(cookieA, "GET", SHARE_PATH);

		expect(await getB.json()).toEqual({ share: null });
		expect(deleteB.status).toBe(204);
		expect(await rowsOf("matchmaker_live_shares", userIdA)).toEqual([before]);
		expect(await getA.json()).toEqual({
			share: { createdAt: created.createdAt, expiresAt: created.expiresAt },
		});
	});
});
