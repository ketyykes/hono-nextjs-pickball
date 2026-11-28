import { describe, it, expect, beforeEach } from "vitest";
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
	});
});
