import { describe, it, expect } from "vitest";
import {
	QUALITY_PRESETS,
	RECORDING_WARN_LEAD_MS,
	buildCameraConstraints,
	resolveQualityTier,
} from "./quality";

describe("resolveQualityTier", () => {
	it("依實際解析度的短邊判定畫質級距", () => {
		expect(resolveQualityTier({ width: 1920, height: 1080 }, "720p")).toBe("1080p");
		// 直向手機：寬高對調，短邊仍是 1080
		expect(resolveQualityTier({ width: 1080, height: 1920 }, "720p")).toBe("1080p");
		expect(resolveQualityTier({ width: 1280, height: 720 }, "1080p")).toBe("720p");
		// 讀不到寬高時沿用所選畫質
		expect(resolveQualityTier({}, "1080p")).toBe("1080p");
		expect(resolveQualityTier({ width: 1920 }, "720p")).toBe("720p");
		expect(resolveQualityTier(null, "720p")).toBe("720p");

		// 級距常數是碼率與上限的唯一來源，鎖定規格表的數字
		expect(QUALITY_PRESETS["720p"]).toMatchObject({
			width: 1280,
			height: 720,
			videoBitsPerSecond: 2_000_000,
			limitMs: 20 * 60 * 1000,
		});
		expect(QUALITY_PRESETS["1080p"]).toMatchObject({
			width: 1920,
			height: 1080,
			videoBitsPerSecond: 4_000_000,
			limitMs: 15 * 60 * 1000,
		});
		expect(RECORDING_WARN_LEAD_MS).toBe(2 * 60 * 1000);
		expect(buildCameraConstraints("1080p")).toEqual({
			video: {
				facingMode: { ideal: "environment" },
				width: { ideal: 1920 },
				height: { ideal: 1080 },
			},
			audio: true,
		});
	});
});
