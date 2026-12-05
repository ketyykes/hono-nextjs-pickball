// 錄影支援偵測：環境由呼叫端以參數傳入，模組頂層不碰任何瀏覽器全域
//（OpenNext prerender 在 workerd 執行，頂層存取 navigator 會炸）。
import type zhTW from "@/messages/zh-TW.json";

export type RecordingSupport = "supported" | "insecure-context" | "unsupported-browser";

export interface RecordingSupportEnv {
	/** `window.isSecureContext` */
	isSecureContext: boolean;
	/** `navigator.mediaDevices?.getUserMedia` 是否存在 */
	hasGetUserMedia: boolean;
	/** `MediaRecorder` 是否存在 */
	hasMediaRecorder: boolean;
}

/** 不支援原因對應的翻譯 key（限定在 recording.support namespace 內）。 */
export type SupportMessageKey = keyof (typeof zhTW)["recording"]["support"];

/** 文案在 messages/*.json；本模組是非 React 模組，只回傳 key，由元件層翻譯。 */
export const RECORDING_SUPPORT_MESSAGE_KEYS: Record<
	Exclude<RecordingSupport, "supported">,
	SupportMessageKey
> = {
	"insecure-context": "insecureContext",
	"unsupported-browser": "unsupportedBrowser",
};

/** 判定順序固定：先看安全連線（缺 API 多半是它造成的），再看 API 是否齊全。 */
export function detectRecordingSupport(env: RecordingSupportEnv): RecordingSupport {
	if (!env.isSecureContext) return "insecure-context";
	if (!env.hasGetUserMedia || !env.hasMediaRecorder) return "unsupported-browser";
	return "supported";
}
