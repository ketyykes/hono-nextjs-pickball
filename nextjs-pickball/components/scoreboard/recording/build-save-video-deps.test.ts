import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildSaveVideoDeps, canShareFile } from "./build-save-video-deps";
import { downloadBlob } from "./downloadBlob";

vi.mock("./downloadBlob", () => ({ downloadBlob: vi.fn() }));

beforeEach(() => {
	vi.mocked(downloadBlob).mockClear();
});

afterEach(() => {
	Reflect.deleteProperty(navigator, "canShare");
	Reflect.deleteProperty(navigator, "share");
});

describe("buildSaveVideoDeps", () => {
	it("下載時使用一般檔案的型別，內容與檔名不變", async () => {
		const file = new File(["video"], "pickleball-20260305-0907.mp4", { type: "video/mp4" });

		buildSaveVideoDeps().download(file, file.name);

		expect(downloadBlob).toHaveBeenCalledTimes(1);
		const [blob, fileName] = vi.mocked(downloadBlob).mock.calls[0];
		expect(blob.type).toBe("application/octet-stream");
		expect(await blob.text()).toBe("video");
		expect(fileName).toBe("pickleball-20260305-0907.mp4");
	});
});

describe("canShareFile", () => {
	it("瀏覽器有分享功能且接受這種檔案才算能分享", () => {
		expect(canShareFile("a.mp4", "video/mp4")).toBe(false);

		const canShare = vi.fn((data: { files: File[] }) => data.files[0].type === "video/mp4");
		Object.defineProperty(navigator, "canShare", { configurable: true, value: canShare });
		expect(canShareFile("a.mp4", "video/mp4")).toBe(false);

		Object.defineProperty(navigator, "share", { configurable: true, value: async () => {} });
		expect(canShareFile("a.mp4", "video/mp4")).toBe(true);
		expect(canShareFile("a.webm", "video/webm")).toBe(false);
	});
});
