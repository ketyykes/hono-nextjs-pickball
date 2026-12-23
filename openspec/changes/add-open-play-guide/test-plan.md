# Test Plan: add-open-play-guide

> 路徑皆在 `nextjs-pickball/` 下。`page.test.tsx` 為整檔載入失敗的真紅燈，工具總覽的比對為斷言失敗；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| open-play-page | 依四個階段列出每一項做法 | 四個階段 | 標題、錨點、文字 | 頁面內容 | unit |
| open-play-page | 頁尾連到速查表、報分練習與常見爭議 | 頁尾的連結 | 連結 | 導覽 | unit |
| open-play-page | 頁面有自己的標題、描述與主要網址 | 頁面的標題與主要網址 | metadata | 搜尋 | unit |
| open-play-page | 首頁好習慣段落有前往這一頁的連結，列印時不顯示 | 首頁段落的入口 | 連結 | 入口 | unit |
| open-play-page | 由錨點開啟，兩種寬度都不溢出 | 由錨點開啟 | 位置、寬度、高度 | 版面 | e2e |
| open-play-page | 首頁入口夠大且能到達 | 由首頁到達 | 網址、高度 | 過場與語系 | e2e |

## 既有測試涵蓋（regression guard）

- 工具總覽頁的公開頁比對：漏列本頁會失敗
- 首頁快照只多出一個入口的文字

## Coverage gaps

- 內容是否符合台灣球場的習慣：須由人確認
