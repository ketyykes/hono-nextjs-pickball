import type { ReactNode } from "react";

// 指南散文的 <strong> 標籤共用同一個處理函式；強調樣式由 Section 的 [&_strong] 統一控制，
// 這裡只輸出語意標籤。不加 "use client"，server 與 client 段落都能匯入。
export function strong(chunks: ReactNode) {
	return <strong>{chunks}</strong>;
}
