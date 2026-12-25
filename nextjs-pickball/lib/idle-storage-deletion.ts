// 一、辨識會刪除閒置網站資料的瀏覽器：使用者 7 天沒有點擊、輕觸或輸入後，WebKit 會刪除該網站的 localStorage，
// 天數以有使用 Safari 的日子計算；加到主畫面的網頁 App 不受影響。
// 依據 https://webkit.org/tracking-prevention/ 的「7-Day Cap on All Script-Writeable Storage」
// 與 https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/。
// 二、辨識由主畫面開啟時資料與瀏覽器分開保存的裝置（依據同上第一頁）。iOS 26 起，加到主畫面的網站預設以網頁 App 開啟：
// https://webkit.org/blog/17333/webkit-features-in-safari-26-0/。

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

function isPhoneOrTablet({ userAgent, maxTouchPoints }: BrowserTraits): boolean {
	return IOS_PATTERN.test(userAgent) || (MAC_PATTERN.test(userAgent) && maxTouchPoints > 1);
}

export function deletesIdleStorage(traits: BrowserTraits): boolean {
	if (traits.isHomeScreenApp) return false;
	return isPhoneOrTablet(traits) || (MAC_PATTERN.test(traits.userAgent) && SAFARI_PATTERN.test(traits.userAgent));
}

/** iPhone 或 iPad 目前由主畫面開啟，資料與瀏覽器分開保存（Android 的主畫面與瀏覽器共用資料）。 */
export function hasSeparateHomeScreenStorage(traits: BrowserTraits): boolean {
	return traits.isHomeScreenApp && isPhoneOrTablet(traits);
}

/** 只能在瀏覽器呼叫。 */
export function currentBrowserTraits(): BrowserTraits {
	// WebKit 專有。本站沒有 manifest，WebKit 的 display-mode 此時固定回報 browser，不能只看 media query
	const { standalone } = navigator as Navigator & { standalone?: boolean };
	return {
		userAgent: navigator.userAgent,
		maxTouchPoints: navigator.maxTouchPoints,
		isHomeScreenApp: standalone === true || window.matchMedia("(display-mode: standalone)").matches,
	};
}
