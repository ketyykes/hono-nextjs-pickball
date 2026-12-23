// 瀏覽器自己印出、與頁面程式無關的 console 訊息。收集 console 問題的測試先以此排除再斷言。

// Firefox 159 起，頁面使用瀏覽器內建的串流 API（Next.js 載入頁面資料時會用到）就會印這句警告。
// 2026-12-23 以 Firefox 162 實測：不含本站程式、只有一段 ReadableStream.pipeThrough 的空白頁也會出現。
const FIREFOX_MICROTASK_NOTICE = "The execution of microtasks on this page was reordered to avoid unsafe execution.";

// 字型還沒下載完就換頁，Firefox 會把被取消的下載記成 error。
// 2152398850 即 NS_BINDING_ABORTED（請求被取消）；檔案不存在或連線失敗是其他代碼，仍會被測試抓到。
const FIREFOX_ABORTED_FONT = /downloadable font: download failed .*status=2152398850 /;

export function isBrowserNoise(text: string): boolean {
	return text.includes(FIREFOX_MICROTASK_NOTICE) || FIREFOX_ABORTED_FONT.test(text);
}
