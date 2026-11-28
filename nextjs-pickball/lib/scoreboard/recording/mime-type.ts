/** 由優先到次要排列：mp4 在 iPhone 與多數播放器相容性最好。 */
export const RECORDING_MIME_CANDIDATES: readonly string[] = [
	"video/mp4;codecs=avc1,mp4a.40.2",
	"video/mp4",
	"video/webm;codecs=vp9,opus",
	"video/webm;codecs=vp8,opus",
	"video/webm",
];

export type RecordingExtension = "mp4" | "webm";

/** 回傳第一個被支援的格式；全不支援時回 undefined（交給瀏覽器預設）。 */
export function pickRecordingMimeType(
	isTypeSupported: (type: string) => boolean,
): string | undefined {
	return RECORDING_MIME_CANDIDATES.find((type) => isTypeSupported(type));
}

/** 依錄影器實際的 mimeType 決定副檔名；空字串（未指定格式）視為 webm。 */
export function extensionForMimeType(mimeType: string): RecordingExtension {
	return mimeType.includes("mp4") ? "mp4" : "webm";
}
