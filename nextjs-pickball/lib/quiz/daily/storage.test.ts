import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EMPTY_DAILY_RECORD, type DailyRecord } from "./record";
import { loadDailyRecord, saveDailyRecord } from "./storage";

const KEY = "quiz:daily:v1";

const RECORD: DailyRecord = { last: { number: 16, choices: [0, 1, 2, 3, 0] }, streak: 3, bestStreak: 7 };

describe("每日挑戰紀錄的儲存", () => {
	beforeEach(() => {
		localStorage.clear();
	});

	afterEach(() => {
		vi.restoreAllMocks();
		localStorage.clear();
	});

	it("儲存後可讀回相同紀錄，沒有資料時為空紀錄", () => {
		expect(loadDailyRecord()).toEqual(EMPTY_DAILY_RECORD);

		saveDailyRecord(RECORD);

		expect(localStorage.getItem(KEY)).not.toBeNull();
		expect(loadDailyRecord()).toEqual(RECORD);
	});

	it("資料損壞或格式不符時視為沒有紀錄", () => {
		const invalidContents = [
			"not json",
			"null",
			JSON.stringify({ ...RECORD, last: { number: 16, choices: [0, 1, 2, 3] } }),
			JSON.stringify({ ...RECORD, streak: -1 }),
			JSON.stringify({ ...RECORD, last: { number: "16", choices: [0, 1, 2, 3, 0] } }),
		];
		for (const content of invalidContents) {
			localStorage.setItem(KEY, content);
			expect(loadDailyRecord(), content).toEqual(EMPTY_DAILY_RECORD);
		}
	});

	it("localStorage 不可用時讀取回空紀錄且寫入不丟錯", () => {
		// 先放一筆有效紀錄：替身沒有生效的話會讀到它，測試不會誤判為通過
		localStorage.setItem(KEY, JSON.stringify(RECORD));
		const getItem = vi.spyOn(localStorage, "getItem").mockImplementation(() => {
			throw new Error("storage disabled");
		});
		const setItem = vi.spyOn(localStorage, "setItem").mockImplementation(() => {
			throw new Error("storage disabled");
		});

		expect(loadDailyRecord()).toEqual(EMPTY_DAILY_RECORD);
		expect(() => saveDailyRecord(RECORD)).not.toThrow();
		expect(getItem).toHaveBeenCalledWith(KEY);
		expect(setItem).toHaveBeenCalledOnce();
	});
});
