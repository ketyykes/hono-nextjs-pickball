# Test Plan: add-tools-overview-page

> 路徑皆在 `nextjs-pickball/` 下。`page.test.tsx` 為整檔載入失敗、結語的兩個 it 為斷言失敗，皆是真紅燈；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| tools-page | 依分類列出每一項工具的名稱、說明與連結 | 四類工具 | 標題、連結 | 頁面內容 | unit |
| tools-page | 每個公開頁都列在總覽，例外只有首頁、本頁、類型結果與對戰分配子頁 | 沒有遺漏的公開頁 | 集合相同 | 避免之後漏加 | unit |
| tools-page | 頁面有自己的標題、描述與主要網址 | 頁面的標題與主要網址 | metadata | 搜尋 | unit |
| tools-page | 首頁在球場段落之前有前往總覽的連結，列印時不顯示 | 首頁的入口 | 連結、位置 | 入口 | unit |
| pickleball-guide-page | 結語在三張卡之後依序提供測驗、計分板、對戰分配與工具總覽的入口 | 結語提供三個入口 | 四個連結 | 入口 | unit |
| pickleball-guide-page | 英文語系的結語入口為英文 | 英文語系的結語入口 | 文字 | 雙語 | unit |
| tools-page | 總覽頁的每個連結都能開啟 | 每個連結都能開啟 | 狀態碼、寬度 | 只有瀏覽器準 | e2e |
| tools-page | 首頁的兩個入口都能到達總覽頁 | 由首頁到達 | 網址、高度 | 過場與語系 | e2e |

## 既有測試涵蓋（regression guard）

- 首頁快照只多出兩個入口的文字；結語既有三個入口的 E2E 零修改

## Coverage gaps

無。
