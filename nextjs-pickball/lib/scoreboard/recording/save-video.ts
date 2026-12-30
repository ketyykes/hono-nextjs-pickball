// 分享與下載皆由呼叫端注入，本模組不碰 navigator 與 DOM。

export interface SaveVideoDeps {
	/** 對應 `navigator.canShare`；不存在代表瀏覽器不支援分享 */
	canShare?: (data: { files: File[] }) => boolean;
	/** 對應 `navigator.share` */
	share?: (data: { files: File[] }) => Promise<void>;
	/** 以 `<a download>` 下載 */
	download: (file: File, fileName: string) => void;
}

/**
 * `downloaded`：已開始下載，影片資料也還在（網頁無從得知檔案是否真的寫完）。
 * `lost`：瀏覽器已清掉影片資料，分享與下載都存不了。
 */
export type DownloadVideoResult = "downloaded" | "lost";

/** `shared`：分享完成；`cancelled`：使用者取消分享，影片還沒存檔。 */
export type SaveVideoResult = "shared" | "cancelled" | DownloadVideoResult;

/**
 * 超過這個大小就不分享。分享時 Safari 會在網頁 process 內用掉約三倍的記憶體，
 * iPhone 的分頁超過上限（約 1.5 GB）會整頁重新載入，影片就沒了。
 */
export const MAX_SHARE_BYTES = 300_000_000;

/**
 * Safari 讀不到檔案時也以 AbortError 拒絕，與使用者取消只差在訊息；
 * Safari 27 讀取超過 100 MiB 的檔案一定如此。當成取消會讓「存影片」看起來沒反應。
 */
function isShareCancelled(error: unknown): boolean {
	if (typeof error !== "object" || error === null) return false;
	const { name, message } = error as { name?: unknown; message?: unknown };
	return name === "AbortError" && !/reading files/i.test(String(message));
}

/**
 * 下載失敗時網頁不會知道，所以下載後確認影片資料還在：
 * Safari 在背景時可能清掉它，此時下載會無聲失敗。
 */
export async function downloadVideo(
	file: File,
	deps: Pick<SaveVideoDeps, "download">,
): Promise<DownloadVideoResult> {
	// 先下載再確認，下載才會在使用者點擊當下發生
	deps.download(file, file.name);
	try {
		// 只讀 1 byte：讀整個檔案會遇到上述的 100 MiB 限制，與資料是否還在無關
		await file.slice(0, 1).arrayBuffer();
		return "downloaded";
	} catch {
		return "lost";
	}
}

/**
 * 優先以 Web Share 分享（iPhone 可由分享選單存到「照片」）。
 * 使用者取消不可改為下載，否則會讓人誤以為已存好；其他失敗才退回下載。
 */
export async function saveVideo(file: File, deps: SaveVideoDeps): Promise<SaveVideoResult> {
	const data = { files: [file] };

	if (file.size <= MAX_SHARE_BYTES && deps.canShare && deps.share && deps.canShare(data)) {
		try {
			await deps.share(data);
			return "shared";
		} catch (error) {
			if (isShareCancelled(error)) return "cancelled";
		}
	}

	return downloadVideo(file, deps);
}
