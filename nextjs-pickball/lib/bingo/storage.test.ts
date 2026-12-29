import { afterEach, describe, expect, it, vi } from "vitest";
import { BINGO_STORAGE_KEY, loadBingo, saveBingo } from "./storage";

describe("賓果卡的本機保存", () => {
	afterEach(() => {
		localStorage.clear();
		vi.restoreAllMocks();
	});

	it("存下後讀回同一張卡與記號", () => {
		saveBingo({ seed: 42, marked: [0, 5, 15] });
		expect(loadBingo()).toEqual({ seed: 42, marked: [0, 5, 15] });
	});

	it("沒有紀錄或內容不正確時視為沒有卡", () => {
		expect(loadBingo()).toBeNull();
		for (const broken of [
			"not json",
			"null",
			"[]",
			'{"seed":-1,"marked":[]}',
			'{"seed":4294967296,"marked":[]}',
			'{"seed":1.5,"marked":[]}',
			'{"seed":1}',
			'{"seed":1,"marked":[16]}',
			'{"seed":1,"marked":["0"]}',
			'{"seed":1,"marked":[2,2]}',
		]) {
			localStorage.setItem(BINGO_STORAGE_KEY, broken);
			expect(loadBingo(), broken).toBeNull();
		}
	});

	it("儲存空間不可用時不拋出錯誤", () => {
		vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
			throw new Error("blocked");
		});
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new Error("blocked");
		});
		expect(loadBingo()).toBeNull();
		expect(() => saveBingo({ seed: 1, marked: [] })).not.toThrow();
	});
});
