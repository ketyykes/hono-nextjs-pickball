import { describe, expect, it } from "vitest";
import { estimateDuration } from "./duration";

describe("比賽時間估算", () => {
	it("同一輪分批用完場地才換下一輪，加總後乘上每場時間", () => {
		// 6 隊循環賽 5 輪、每輪 3 場；2 面場每輪要兩批，共 10 批
		expect(estimateDuration({ format: "roundRobin", teams: 6, courts: 2, minutesPerMatch: 20 })).toEqual({
			matches: 15,
			minutes: 200,
		});
		expect(estimateDuration({ format: "roundRobin", teams: 6, courts: 3, minutesPerMatch: 20 }).minutes).toBe(100);
		// 奇數隊每輪少一場：5 輪、每輪 2 場
		expect(estimateDuration({ format: "roundRobin", teams: 5, courts: 1, minutesPerMatch: 15 })).toEqual({
			matches: 10,
			minutes: 150,
		});
	});

	it("單淘汰依實際開打的場次計算，場地多於場次時不會更快", () => {
		// 8 隊：4、2、1 場
		expect(estimateDuration({ format: "knockout", teams: 8, courts: 2, minutesPerMatch: 20 })).toEqual({
			matches: 7,
			minutes: 80,
		});
		expect(estimateDuration({ format: "knockout", teams: 8, courts: 6, minutesPerMatch: 20 }).minutes).toBe(60);
		// 5 隊：首輪只有 1 場，其餘輪空
		expect(estimateDuration({ format: "knockout", teams: 5, courts: 1, minutesPerMatch: 30 })).toEqual({
			matches: 4,
			minutes: 120,
		});
	});
});
