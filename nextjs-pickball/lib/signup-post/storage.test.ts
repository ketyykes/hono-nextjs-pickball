import { afterEach, describe, expect, it, vi } from "vitest";
import { EMPTY_SIGNUP_POST } from "./signup-post";
import { loadSignupPost, saveSignupPost, SIGNUP_POST_KEY } from "./storage";

const SAVED = { ...EMPTY_SIGNUP_POST, date: "2026-12-26", place: "運動中心", capacity: 12, includeCheatsheet: false };

describe("開團內容的保存", () => {
	afterEach(() => {
		vi.restoreAllMocks();
		localStorage.clear();
	});

	it("還原上次的內容，過去的日期清空", () => {
		expect(loadSignupPost("2026-12-26")).toEqual(EMPTY_SIGNUP_POST);
		saveSignupPost(SAVED);
		expect(loadSignupPost("2026-12-26")).toEqual(SAVED);
		expect(loadSignupPost("2026-12-27")).toEqual({ ...SAVED, date: "" });
	});

	it("內容損壞或儲存不可用時使用預設值，不拋出錯誤", () => {
		for (const broken of ["{", "null", "[]", '"x"']) {
			localStorage.setItem(SIGNUP_POST_KEY, broken);
			expect(loadSignupPost("2026-12-26"), broken).toEqual(EMPTY_SIGNUP_POST);
		}
		localStorage.setItem(SIGNUP_POST_KEY, JSON.stringify({ place: "運動中心", fee: 150, capacity: 999, date: "明天" }));
		expect(loadSignupPost("2026-12-26")).toEqual({ ...EMPTY_SIGNUP_POST, place: "運動中心" });

		vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
			throw new Error("blocked");
		});
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new Error("blocked");
		});
		expect(loadSignupPost("2026-12-26")).toEqual(EMPTY_SIGNUP_POST);
		expect(() => saveSignupPost(SAVED)).not.toThrow();
	});
});
