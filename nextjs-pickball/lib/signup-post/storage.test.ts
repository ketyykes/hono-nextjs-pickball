import { afterEach, describe, expect, it, vi } from "vitest";
import { EMPTY_SIGNUP_POST } from "./signup-post";
import { loadSignupPost, saveSignupPost, SIGNUP_POST_KEY } from "./storage";

const SAVED = { ...EMPTY_SIGNUP_POST, date: "2026-12-26", place: "運動中心", capacity: 12, includeCheatsheet: true };

describe("開團內容的保存", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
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
		for (const [capacity, date, startTime] of [[999, "明天", "garbage"], [3, "2099-99-99", "7:00"], [4.5, "20266-12-26", "19:00:00"]]) {
			localStorage.setItem(
				SIGNUP_POST_KEY,
				JSON.stringify({ place: "運動中心", fee: 150, includeCheatsheet: "yes", capacity, date, startTime }),
			);
			expect(loadSignupPost("2026-12-26"), String(date)).toEqual({ ...EMPTY_SIGNUP_POST, place: "運動中心" });
		}

		const blocked = () => {
			throw new Error("blocked");
		};
		vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked });
		expect(loadSignupPost("2026-12-26")).toEqual(EMPTY_SIGNUP_POST);
		expect(() => saveSignupPost(SAVED)).not.toThrow();
	});
});
