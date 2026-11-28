import { describe, it, expect } from "vitest";
import { extensionForMimeType, pickRecordingMimeType } from "./mime-type";

function supportsOnly(...supported: string[]): (type: string) => boolean {
	return (type) => supported.includes(type);
}

describe("recording mime type", () => {
	it("優先選擇 mp4，不支援時依序改用 webm", () => {
		expect(
			pickRecordingMimeType(supportsOnly("video/webm;codecs=vp8,opus", "video/webm")),
		).toBe("video/webm;codecs=vp8,opus");
		expect(pickRecordingMimeType(supportsOnly("video/mp4"))).toBe("video/mp4");
		expect(pickRecordingMimeType(supportsOnly())).toBeUndefined();

		// mp4 與 webm 都支援時 mp4 優先（iPhone 只錄得出 mp4，順序即相容性決策）
		expect(
			pickRecordingMimeType(supportsOnly("video/webm;codecs=vp9,opus", "video/mp4")),
		).toBe("video/mp4");
	});

	it("副檔名依錄影器實際格式決定", () => {
		expect(extensionForMimeType("video/mp4;codecs=avc1")).toBe("mp4");
		expect(extensionForMimeType("video/webm;codecs=vp9")).toBe("webm");
		expect(extensionForMimeType("")).toBe("webm");
	});
});
