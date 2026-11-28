// 錄影支援偵測：環境由呼叫端以參數傳入，模組頂層不碰任何瀏覽器全域
//（OpenNext prerender 在 workerd 執行，頂層存取 navigator 會炸）。

export type RecordingSupport = "supported" | "insecure-context" | "unsupported-browser";

export interface RecordingSupportEnv {
	/** `window.isSecureContext` */
	isSecureContext: boolean;
	/** `navigator.mediaDevices?.getUserMedia` 是否存在 */
	hasGetUserMedia: boolean;
	/** `MediaRecorder` 是否存在 */
	hasMediaRecorder: boolean;
}

export const RECORDING_SUPPORT_MESSAGES: Record<
	Exclude<RecordingSupport, "supported">,
	string
> = {
	"insecure-context": "錄影需要安全連線（https），請改用正式網址開啟",
	"unsupported-browser": "此瀏覽器不支援錄影，請改用 Safari 或 Chrome 開啟",
};

/** 判定順序固定：先看安全連線（缺 API 多半是它造成的），再看 API 是否齊全。 */
export function detectRecordingSupport(env: RecordingSupportEnv): RecordingSupport {
	if (!env.isSecureContext) return "insecure-context";
	if (!env.hasGetUserMedia || !env.hasMediaRecorder) return "unsupported-browser";
	return "supported";
}
