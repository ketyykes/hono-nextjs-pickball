// 辨識會刪除閒置網站資料的瀏覽器：使用者 7 天沒有點擊、輕觸或輸入後，WebKit 會刪除該網站的 localStorage，
// 天數以有使用 Safari 的日子計算；加到主畫面的網頁 App 不受影響。
// 依據 https://webkit.org/tracking-prevention/ 的「7-Day Cap on All Script-Writeable Storage」
// 與 https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/。

export interface BrowserTraits {
	userAgent: string;
	/** `navigator.maxTouchPoints`：iPad 預設送出 Mac 的 User-Agent，靠觸控點數分辨 */
	maxTouchPoints: number;
	/** 由主畫面以網頁 App 開啟 */
	isHomeScreenApp: boolean;
}

/** iPhone 與 iPad 上的瀏覽器幾乎都使用 WebKit；官方沒有逐一說明 Safari 以外的 App，這裡保守地一律視為會刪除。 */
const IOS_PATTERN = /\b(?:iPhone|iPad|iPod)\b/;
const MAC_PATTERN = /\bMacintosh\b/;
/** macOS 的 Chrome、Edge 與 Firefox 都不帶 `Version/` */
const SAFARI_PATTERN = /\bVersion\/\S+ Safari\//;

function isAppleWebKit({ userAgent, maxTouchPoints }: BrowserTraits): boolean {
	if (IOS_PATTERN.test(userAgent)) return true;
	return MAC_PATTERN.test(userAgent) && (maxTouchPoints > 1 || SAFARI_PATTERN.test(userAgent));
}

export function deletesIdleStorage(traits: BrowserTraits): boolean {
	return !traits.isHomeScreenApp && isAppleWebKit(traits);
}

/** 目前由主畫面開啟，而且資料與瀏覽器分開保存（Android 的主畫面與瀏覽器共用資料）。 */
export function hasSeparateHomeScreenStorage(traits: BrowserTraits): boolean {
	return traits.isHomeScreenApp && isAppleWebKit(traits);
}

/** 只能在瀏覽器呼叫。 */
export function currentBrowserTraits(): BrowserTraits {
	return {
		userAgent: navigator.userAgent,
		maxTouchPoints: navigator.maxTouchPoints,
		isHomeScreenApp: window.matchMedia("(display-mode: standalone)").matches,
	};
}
