# Test Plan: add-court-setup-guide

> 路徑皆在 `nextjs-pickball/` 下。5 個 it 皆為真紅燈（整檔載入失敗）。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| court-setup-guide | 依序列出羽球場、空地與收尾三段步驟 | 三個段落的步驟 | 錨點、順序、兩語系內容 | 順序錯了會貼錯 | unit |
| court-setup-guide | 文案中的尺寸等於規則書英尺換算的結果 | 文案的尺寸等於規則書換算值 | 由英尺重算後比對 | 數字錯了整個場地就錯 | unit |
| court-setup-guide | 示意圖依比例畫出要貼、沿用與不算的線 | 示意圖的線條 | 線條數量、位置、圖例 | 圖與文字不可矛盾 | unit |
| court-setup-guide | 頁面有自己的標題、描述與主要網址 | 頁面的標題與主要網址 | metadata | 搜尋結果的呈現 | unit |
| court-setup-guide | 首頁場地段落有前往貼線教學的連結，列印時不顯示 | 場地段落的入口 | 連結數、名稱、列印標記 | 沒有入口就找不到 | unit |

## 既有測試涵蓋（regression guard）

- `/en/court-setup` 不含中日韓字元：`tests/e2e/i18n/no-cjk.spec.ts` 加一條
- 首頁中文快照：更新後差異限於入口文字

## Coverage gaps

- 實際在球館照著貼：須由人確認
- 示意圖文字在 320 寬不重疊：目視
