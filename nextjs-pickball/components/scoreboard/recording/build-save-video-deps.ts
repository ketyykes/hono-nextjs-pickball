import type { SaveVideoDeps } from "@/lib/scoreboard/recording/save-video";
import { downloadBlob } from "./downloadBlob";

// 影片與戰報圖片共用。
// 分享與下載都在這裡組好，且只在使用者點擊的同一個呼叫堆疊內使用：
// iPhone 的 navigator.share 必須在使用者手勢內直接呼叫
export function buildSaveVideoDeps(): SaveVideoDeps {
	const deps: SaveVideoDeps = {
		download: (file, fileName) => downloadBlob(file, fileName),
	};
	if (typeof navigator.canShare === "function") {
		deps.canShare = (data) => navigator.canShare(data);
	}
	if (typeof navigator.share === "function") {
		deps.share = (data) => navigator.share(data);
	}
	return deps;
}

/**
 * 下載影片檔。iPhone 的 Safari 遇到看得懂的型別（已有回報的是文字、PDF 與圖片）可能在目前分頁
 * 直接打開而不下載（WebKit bug 263608）；影片若也如此，計分板會被換掉、影片也跟著消失，
 * 所以依該 bug 的繞法標成一般檔案。檔案種類由檔名的副檔名決定，不受影響。
 */
export function downloadVideoFile(file: File): void {
	downloadBlob(new Blob([file], { type: "application/octet-stream" }), file.name);
}

/** 這個瀏覽器能不能用系統分享選單分享這種檔案。只看檔名與型別，不必先準備好檔案。 */
export function canShareFile(fileName: string, type: string): boolean {
	const { canShare, share } = buildSaveVideoDeps();
	return share !== undefined && canShare?.({ files: [new File([], fileName, { type })] }) === true;
}
