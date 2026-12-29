# Test Plan: add-faq-page

> 路徑皆在 `nextjs-pickball/` 下。`page.test.tsx` 為整檔載入失敗的真紅燈，工具總覽為執行失敗；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| faq-page | 依分類列出每一題的問題、回答與詳細說明的連結 | 三類問題 | 標題、錨點、文字、連結 | 頁面內容 | unit |
| faq-page | 頁面有自己的標題、描述與主要網址 | 頁面的標題與主要網址 | metadata | 搜尋 | unit |
| faq-page | 首頁指南開頭有前往這一頁的連結，列印時不顯示 | 首頁與工具總覽頁的入口 | 連結 | 入口 | unit |
| faq-page | 依分類列出每一項工具的名稱、說明與連結 | 首頁與工具總覽頁的入口 | 清單 | 入口 | unit |
| faq-page | 由首頁進入，再由答案前往詳細說明 | 由首頁到達並前往詳細說明 | 網址、高度 | 真實流程 | e2e |
| faq-page | 由問題的錨點開啟時，問題在導覽列下方 | 由錨點開啟 | 位置 | 分享連結 | e2e |

## 既有測試涵蓋（regression guard）

- 首頁快照只多出一個入口的文字

## Coverage gaps

- 回答是否合乎台灣的情況：須由人確認
