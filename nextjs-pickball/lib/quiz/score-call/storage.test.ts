import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadBestScore, saveBestScore } from "./storage";

const KEY = "quiz:score-call:best:v1";

describe("報分練習的最佳紀錄", () => {
	beforeEach(() => localStorage.clear());
	afterEach(() => vi.restoreAllMocks());

	it("寫入後讀回最佳紀錄", () => {
		saveBestScore(12);
		expect(localStorage.getItem(KEY)).toBe("12");
		expect(loadBestScore()).toBe(12);

		// 另一個分頁可能已寫入更高的紀錄
		saveBestScore(5);
		expect(loadBestScore()).toBe(12);
	});

	it("沒有紀錄、內容損壞或儲存不可用時為 0 且不拋錯", () => {
		expect(loadBestScore()).toBe(0);
		for (const damaged of ["{", "-1", "1.5", '"3"']) {
			localStorage.setItem(KEY, damaged);
			expect(loadBestScore(), damaged).toBe(0);
		}

		const refuse = () => {
			throw new DOMException("", "SecurityError");
		};
		vi.spyOn(Storage.prototype, "getItem").mockImplementation(refuse);
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(refuse);
		expect(loadBestScore()).toBe(0);
		expect(() => saveBestScore(5)).not.toThrow();
	});
});
