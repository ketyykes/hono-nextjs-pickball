import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { clearLiveShareCache, readLiveShareCache, writeLiveShareCache } from "./share-cache";

// 43 字元 base64url 的假分享碼（非真實值）
const TOKEN = "abc_DEF-0123456789abcdefghijklmnopqrstuvwxy";
const CREATED_AT = "2026-12-12T01:00:00.000Z";
const OTHER_CREATED_AT = "2026-12-12T02:00:00.000Z";
const EXPIRES_AT = "2026-12-12T13:00:00.000Z";
const KEY = "matchmaker:live-share:v1";

describe("share-cache", () => {
	beforeEach(() => {
		sessionStorage.clear();
		localStorage.clear();
	});

	afterEach(() => {
		sessionStorage.clear();
		localStorage.clear();
	});

	it("分享連結暫存只在同一帳號與同一建立時間時取回，撤銷後清除", () => {
		writeLiveShareCache({ userId: "user-a", token: TOKEN, createdAt: CREATED_AT, expiresAt: EXPIRES_AT });

		expect(readLiveShareCache("user-a", CREATED_AT)).toEqual({ token: TOKEN, expiresAt: EXPIRES_AT });
		expect(readLiveShareCache("user-a", OTHER_CREATED_AT)).toBeNull();
		expect(readLiveShareCache("user-b", CREATED_AT)).toBeNull();

		// 暫存只放在 sessionStorage，不跨分頁、不進 localStorage
		expect(sessionStorage.getItem(KEY)).not.toBeNull();
		expect(localStorage.length).toBe(0);

		clearLiveShareCache();
		expect(readLiveShareCache("user-a", CREATED_AT)).toBeNull();
		expect(sessionStorage.getItem(KEY)).toBeNull();
	});
});
