# Test Plan: add-racket-switch-guide

> 路徑皆在 `nextjs-pickball/` 下。`page.test.tsx` 為整檔載入失敗的真紅燈，工具總覽的比對為斷言失敗；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| racket-switch-guide | 三種球各有規則差異表、用得上的底子與要改的習慣 | 三種球的內容 | 標題、錨點、表格、文字 | 頁面內容 | unit |
| racket-switch-guide | 頁尾連到第一次去臨打、速查表與練習菜單 | 頁尾的連結 | 連結 | 導覽 | unit |
| racket-switch-guide | 頁面有自己的標題、描述與主要網址 | 頁面的標題與主要網址 | metadata | 搜尋 | unit |
| racket-switch-guide | 首頁場地段落有前往這一頁的連結，列印時不顯示 | 首頁段落的入口 | 連結 | 入口 | unit |
| racket-switch-guide | 依分類列出每一項工具的名稱、說明與連結 | 工具總覽頁列出本頁 | 清單 | 入口 | unit |
| racket-switch-guide | 由錨點開啟，兩種寬度的表格都不溢出 | 由錨點開啟 | 位置、寬度、高度 | 版面 | e2e |
| racket-switch-guide | 首頁入口夠大且能到達 | 由首頁到達 | 網址、高度 | 過場與語系 | e2e |

## 既有測試涵蓋（regression guard）

- 工具總覽頁的公開頁比對：漏列本頁會失敗
- 首頁快照只多出一個入口的文字

## Coverage gaps

- 打法建議是否合用：須由人確認
