import { describe, it, expect, beforeEach, vi } from "vitest";
import { readRecordingQuality, writeRecordingQuality } from "./quality-storage";

describe("recording quality storage", () => {
	beforeEach(() => {
		localStorage.clear();
	});

	it("未存過或存了無效值時畫質預設為 720p", () => {
		expect(readRecordingQuality()).toBe("720p");

		localStorage.setItem("scoreboard:recording-quality:v1", "4k");
		expect(readRecordingQuality()).toBe("720p");
	});

	it("寫入的畫質會在下次讀取時取回", () => {
		writeRecordingQuality("1080p");

		expect(readRecordingQuality()).toBe("1080p");
		expect(localStorage.getItem("scoreboard:recording-quality:v1")).not.toBeNull();

		// 私密模式或配額已滿時讀寫會丟例外：讀回預設、寫入不拋錯
		// （happy-dom 的 localStorage 不走 Storage.prototype，改以替身整個取代）
		vi.stubGlobal("localStorage", {
			getItem: () => {
				throw new Error("denied");
			},
			setItem: () => {
				throw new Error("quota");
			},
		});
		try {
			expect(readRecordingQuality()).toBe("720p");
			expect(() => writeRecordingQuality("1080p")).not.toThrow();
		} finally {
			vi.unstubAllGlobals();
		}
	});
});
