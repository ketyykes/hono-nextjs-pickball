// 辨識 App 內嵌的瀏覽器。Google 不接受內嵌瀏覽器發出的登入請求，登入頁因此要引導使用者改用手機的瀏覽器。
// App 改版可能改變 User-Agent：認不得時回傳 null，維持一般流程。

/** `line` 另有開啟外部瀏覽器的網址參數，其他 App 沒有 */
export type InAppBrowser = "line" | "other";

const LINE_PATTERN = /\bLine\/\d/;
/** Facebook 與 Messenger、Instagram、Android WebView */
const OTHER_PATTERN = /\bFBAN\/|\bFBAV\/|\bFB_IAB\/|\bInstagram \d|; wv\)/;

export function detectInAppBrowser(userAgent: string): InAppBrowser | null {
	if (LINE_PATTERN.test(userAgent)) return "line";
	if (OTHER_PATTERN.test(userAgent)) return "other";
	return null;
}
