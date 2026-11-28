import { describe, it, expect, vi } from "vitest";
import { saveVideo } from "./save-video";

function makeFile(): File {
	return new File(["video"], "pickleball-20260305-0907.mp4", { type: "video/mp4" });
}

describe("saveVideo", () => {
	it("可分享檔案時以 Web Share 分享並標記已存檔", async () => {
		const file = makeFile();
		const canShare = vi.fn(() => true);
		const share = vi.fn(async () => {});
		const download = vi.fn();

		const result = await saveVideo(file, { canShare, share, download });

		expect(result).toBe("saved");
		expect(canShare).toHaveBeenCalledWith({ files: [file] });
		expect(share).toHaveBeenCalledTimes(1);
		expect(share).toHaveBeenCalledWith({ files: [file] });
		expect(download).not.toHaveBeenCalled();
	});

	it("使用者取消分享時維持未存檔且不改為下載", async () => {
		const file = makeFile();
		const share = vi.fn(async () => {
			throw new DOMException("使用者取消", "AbortError");
		});
		const download = vi.fn();

		const result = await saveVideo(file, { canShare: () => true, share, download });

		expect(result).toBe("cancelled");
		expect(download).not.toHaveBeenCalled();
	});

	it("無法分享或分享失敗時改為下載", async () => {
		const file = makeFile();

		// 沒有 canShare（桌機與舊瀏覽器）
		const downloadWithoutShare = vi.fn();
		const noShareResult = await saveVideo(file, { download: downloadWithoutShare });
		expect(noShareResult).toBe("saved");
		expect(downloadWithoutShare).toHaveBeenCalledTimes(1);
		expect(downloadWithoutShare).toHaveBeenCalledWith(file, file.name);

		// canShare 回 false（瀏覽器不接受影片檔）
		const downloadCannotShare = vi.fn();
		const share = vi.fn();
		await saveVideo(file, { canShare: () => false, share, download: downloadCannotShare });
		expect(share).not.toHaveBeenCalled();
		expect(downloadCannotShare).toHaveBeenCalledTimes(1);

		// 分享以 AbortError 以外的錯誤失敗
		const downloadAfterFailure = vi.fn();
		const failedShare = vi.fn(async () => {
			throw new DOMException("不允許", "NotAllowedError");
		});
		const failedResult = await saveVideo(file, {
			canShare: () => true,
			share: failedShare,
			download: downloadAfterFailure,
		});
		expect(failedResult).toBe("saved");
		expect(downloadAfterFailure).toHaveBeenCalledTimes(1);
		expect(downloadAfterFailure).toHaveBeenCalledWith(file, file.name);
	});
});
