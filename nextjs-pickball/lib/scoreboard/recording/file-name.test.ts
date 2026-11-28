import { describe, it, expect } from "vitest";
import { buildRecordingBaseName } from "./file-name";

describe("buildRecordingBaseName", () => {
	it("檔名以錄影開始的本地時間組成", () => {
		// 月份從 0 起算：2 代表三月；單位數的月、日、時、分都要補零
		expect(buildRecordingBaseName(new Date(2026, 2, 5, 9, 7))).toBe("pickleball-20260305-0907");
		expect(buildRecordingBaseName(new Date(2026, 11, 25, 18, 30))).toBe(
			"pickleball-20261225-1830",
		);
	});
});
