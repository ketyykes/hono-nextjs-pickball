import { afterEach, describe, expect, it, vi } from "vitest";
import { EXPECTED_USER_ID_HEADER } from "@pickball/core/api/headers";
import { createLiveShare, fetchLiveShare, revokeLiveShare } from "./share-api";

// 43 字元 base64url 的假分享碼（非真實值）
const TOKEN = "abc_DEF-0123456789abcdefghijklmnopqrstuvwxy";
const CREATED_AT = "2026-12-12T01:00:00.000Z";
const EXPIRES_AT = "2026-12-12T13:00:00.000Z";

function jsonResponse(body: unknown): Response {
	return new Response(JSON.stringify(body), {
		status: 200,
		headers: { "Content-Type": "application/json" },
	});
}

describe("share-api", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("分享 API 以預期帳號標頭呼叫查詢、建立與撤銷", async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValueOnce(jsonResponse({ share: null }))
			.mockResolvedValueOnce(jsonResponse({ token: TOKEN, createdAt: CREATED_AT, expiresAt: EXPIRES_AT }))
			.mockResolvedValueOnce(new Response(null, { status: 204 }));
		vi.stubGlobal("fetch", fetchMock);

		const queried = await fetchLiveShare("user-a");
		const created = await createLiveShare("user-a");
		const revoked = await revokeLiveShare("user-a");

		expect(fetchMock).toHaveBeenCalledTimes(3);
		const methods = fetchMock.mock.calls.map(([, init]) => init?.method);
		expect(methods).toEqual(["GET", "POST", "DELETE"]);
		for (const [input, init] of fetchMock.mock.calls) {
			expect(input).toBe("/api/matchmaker/live-share");
			expect((init?.headers as Record<string, string>)[EXPECTED_USER_ID_HEADER]).toBe("user-a");
			expect(init?.body).toBeUndefined();
		}

		expect(queried).toEqual({ kind: "ok", value: { share: null } });
		expect(created).toEqual({
			kind: "ok",
			value: { token: TOKEN, createdAt: CREATED_AT, expiresAt: EXPIRES_AT },
		});
		expect(revoked.kind).toBe("ok");
	});
});
