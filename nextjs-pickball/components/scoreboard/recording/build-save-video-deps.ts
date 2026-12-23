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
