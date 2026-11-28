// 分享與下載皆由呼叫端注入，本模組不碰 navigator 與 DOM。

export interface SaveVideoDeps {
	/** 對應 `navigator.canShare`；不存在代表瀏覽器不支援分享 */
	canShare?: (data: { files: File[] }) => boolean;
	/** 對應 `navigator.share` */
	share?: (data: { files: File[] }) => Promise<void>;
	/** 以 `<a download>` 下載 */
	download: (file: File, fileName: string) => void;
}

/** `saved`：已存檔（分享完成或已下載）；`cancelled`：使用者取消分享，維持未存檔。 */
export type SaveVideoResult = "saved" | "cancelled";

function isAbortError(error: unknown): boolean {
	return (
		typeof error === "object" &&
		error !== null &&
		"name" in error &&
		(error as { name: unknown }).name === "AbortError"
	);
}

/**
 * 優先以 Web Share 分享（iPhone 可由分享選單存到「照片」）。
 * 使用者取消不可改為下載，否則會讓人誤以為已存好；其他失敗才退回下載。
 */
export async function saveVideo(file: File, deps: SaveVideoDeps): Promise<SaveVideoResult> {
	const data = { files: [file] };

	if (deps.canShare && deps.share && deps.canShare(data)) {
		try {
			await deps.share(data);
			return "saved";
		} catch (error) {
			if (isAbortError(error)) return "cancelled";
		}
	}

	deps.download(file, file.name);
	return "saved";
}
