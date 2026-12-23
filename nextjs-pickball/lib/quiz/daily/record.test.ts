import { describe, expect, it } from "vitest";

import {
	canReplaceProgress,
	currentStreak,
	EMPTY_DAILY_RECORD,
	recordResult,
	type DailyRecord,
	type DailyResult,
} from "./record";

function resultOf(number: number, choices: number[] = [0, 1, 2, 3, 0]): DailyResult {
	return { number, choices };
}

describe("每日挑戰的紀錄與連續天數", () => {
	it("前一天也完成時連續天數加一並更新最佳紀錄", () => {
		const record: DailyRecord = { last: resultOf(16), streak: 1, bestStreak: 1 };
		const next = resultOf(17, [1, 1, 1, 1, 1]);

		expect(recordResult(record, next, 17)).toEqual({ last: next, streak: 2, bestStreak: 2 });
	});

	it("中斷一天後從 1 起算且保留最佳紀錄", () => {
		const record: DailyRecord = { last: resultOf(16), streak: 4, bestStreak: 6 };

		expect(recordResult(record, resultOf(18), 18)).toEqual({ last: resultOf(18), streak: 1, bestStreak: 6 });
	});

	it("同一天的第二次結果不改寫紀錄", () => {
		const record: DailyRecord = { last: resultOf(16), streak: 1, bestStreak: 1 };

		expect(recordResult(record, resultOf(16, [3, 3, 3, 3, 3]), 16)).toBe(record);
	});

	it("較舊的挑戰不覆蓋較新的紀錄，晚於今天的紀錄除外", () => {
		const record: DailyRecord = { last: resultOf(17), streak: 5, bestStreak: 5 };

		expect(recordResult(record, resultOf(16), 17)).toBe(record);
		// 今天才 16 號，17 號的紀錄來自調快過的裝置時鐘
		expect(recordResult(record, resultOf(16), 16)).toEqual({ last: resultOf(16), streak: 1, bestStreak: 5 });
	});

	it("較舊的進度不覆蓋較新的進度，晚於今天的進度除外", () => {
		const newer = resultOf(17, [0, 1]);
		const older = resultOf(16, [0]);

		expect(canReplaceProgress(newer, older, 17)).toBe(false);
		// 今天才 16 號，17 號的進度來自調快過的裝置時鐘
		expect(canReplaceProgress(newer, older, 16)).toBe(true);
	});

	it("今天與昨天都沒完成時目前連續天數為 0", () => {
		const record: DailyRecord = { last: resultOf(16), streak: 4, bestStreak: 6 };

		expect(currentStreak(record, 16)).toBe(4);
		expect(currentStreak(record, 17)).toBe(4);
		expect(currentStreak(record, 18)).toBe(0);
		expect(currentStreak(EMPTY_DAILY_RECORD, 16)).toBe(0);
	});
});
