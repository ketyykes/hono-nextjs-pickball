/**
 * 對話框沒有 Trigger 時，關閉後把焦點還給開啟它的按鈕；按鈕已不在畫面上時改用 fallback。
 * 開啟者由點擊事件記下，不讀 document.activeElement：部分瀏覽器以指標點擊時不讓按鈕取得焦點。
 * 不捲動頁面：刪除名單下方的參賽者後，焦點移到標題不該讓畫面跳回頂端。
 */
export function returnFocusOnClose(
	event: Event,
	opener: HTMLElement | null,
	fallback: HTMLElement | null,
): void {
	event.preventDefault();
	const target = opener?.isConnected ? opener : fallback;
	target?.focus({ preventScroll: true });
}
