// components/scoreboard/recording/downloadBlob.ts
// 「Blob → 暫時 <a download> → 觸發下載 → 清理」樣板，比照 components/matchmaker/downloadTextFile.ts。
// 影片與字幕檔都走這裡；屬瀏覽器 I/O，本檔不含任何網域邏輯，由元件測試 mock、E2E 驗收。
export function downloadBlob(blob: Blob, fileName: string): void {
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = fileName;
	document.body.appendChild(anchor);
	anchor.click();
	document.body.removeChild(anchor);
	URL.revokeObjectURL(url);
}
