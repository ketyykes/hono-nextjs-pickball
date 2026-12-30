import { describe, it, expect, vi } from "vitest";
import { MAX_SHARE_BYTES, downloadVideo, saveVideo } from "./save-video";

function makeFile(): File {
	return new File(["video"], "pickleball-20260305-0907.mp4", { type: "video/mp4" });
}

/** 只改大小、不真的配置記憶體 */
function makeFileOfSize(size: number): File {
	const file = makeFile();
	Object.defineProperty(file, "size", { value: size });
	return file;
}

/** 瀏覽器已清掉資料的影片：物件還在，內容讀不到 */
function makeLostFile(): File {
	const file = makeFile();
	const lost = () => Promise.reject(new DOMException("The object can not be found here.", "NotFoundError"));
	file.slice = () => Object.assign(new Blob(), { arrayBuffer: lost });
	file.arrayBuffer = lost;
	return file;
}

// Safari 讀不到檔案時丟的錯誤：名稱與使用者取消相同，只有訊息不同
function rejectAsUnreadable(): Promise<void> {
	return Promise.reject(new DOMException("Abort due to error while reading files.", "AbortError"));
}

describe("saveVideo", () => {
	it("可分享檔案時以 Web Share 分享並標記已存檔", async () => {
		const file = makeFile();
		const canShare = vi.fn(() => true);
		const share = vi.fn(async () => {});
		const download = vi.fn();

		const result = await saveVideo(file, { canShare, share, download });

		expect(result).toBe("shared");
		expect(canShare).toHaveBeenCalledWith({ files: [file] });
		expect(share).toHaveBeenCalledTimes(1);
		expect(share).toHaveBeenCalledWith({ files: [file] });
		expect(download).not.toHaveBeenCalled();
	});

	it("使用者取消分享時維持未存檔且不改為下載", async () => {
		const file = makeFile();
		const share = vi.fn(async () => {
			throw new DOMException("Abort due to cancellation of share.", "AbortError");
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
		expect(noShareResult).toBe("downloaded");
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
		expect(failedResult).toBe("downloaded");
		expect(downloadAfterFailure).toHaveBeenCalledTimes(1);
		expect(downloadAfterFailure).toHaveBeenCalledWith(file, file.name);
	});

	it("瀏覽器讀不到影片而分享失敗時改為下載", async () => {
		const file = makeFile();
		const download = vi.fn();

		const result = await saveVideo(file, { canShare: () => true, share: rejectAsUnreadable, download });

		expect(result).toBe("downloaded");
		expect(download).toHaveBeenCalledTimes(1);
		expect(download).toHaveBeenCalledWith(file, file.name);
	});

	it("影片超過 300 MB 時不分享直接下載", async () => {
		expect(MAX_SHARE_BYTES).toBe(300_000_000);
		const share = vi.fn(async () => {});
		const download = vi.fn();
		const deps = { canShare: () => true, share, download };

		expect(await saveVideo(makeFileOfSize(300_000_001), deps)).toBe("downloaded");
		expect(share).not.toHaveBeenCalled();
		expect(download).toHaveBeenCalledTimes(1);

		expect(await saveVideo(makeFileOfSize(300_000_000), deps)).toBe("shared");
		expect(share).toHaveBeenCalledTimes(1);
		expect(download).toHaveBeenCalledTimes(1);
	});

	it("影片資料已遺失時回報遺失而不是已下載", async () => {
		const deps = { canShare: () => true, share: rejectAsUnreadable, download: vi.fn() };

		expect(await saveVideo(makeLostFile(), deps)).toBe("lost");
		expect(await downloadVideo(makeLostFile(), deps)).toBe("lost");
		// 對照：資料還在時不會誤報
		expect(await downloadVideo(makeFile(), deps)).toBe("downloaded");
	});
});
