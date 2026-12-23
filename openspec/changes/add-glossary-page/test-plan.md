# Test Plan: add-glossary-page

> 路徑皆在 `nextjs-pickball/` 下。前 4 個 it 為整檔載入失敗的真紅燈，審查後補的 2 個 it 也先看到失敗；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| glossary-page | 依分類列出每個術語的名稱與解釋，中文頁附英文 | 四類術語 | 錨點、順序、兩語系內容 | 主要內容 | unit |
| glossary-page | 頁面有自己的標題、描述與主要網址 | 頁面的標題與主要網址 | metadata | 搜尋結果的呈現 | unit |
| glossary-page | 首頁擊球術語段落有前往術語表的連結，列印時不顯示 | 擊球術語段落的入口 | 連結數、名稱、列印標記 | 沒有入口就找不到 | unit |
| glossary-page | 依中英文名稱篩選，忽略大小寫、空白與連字號 | 篩選術語 | 結果、數量、清空 | 唯一的互動邏輯 | unit |
| glossary-page | 注音組字中不篩選，選好字才篩選 | 輸入法組字 | 組字前後的清單 | 注音是主要輸入方式 | unit |
| glossary-page | 用站上其他頁面的說法也搜尋得到 | 站上其他頁面的說法 | 五個查詢 | 由首頁點進來的人會這樣查 | unit |
| glossary-page | 停用 JavaScript 時列出全部術語 | 停用 JavaScript | 詞數 | 伺服器輸出完整內容 | e2e |
| glossary-page | 首頁入口夠大且能到達術語表 | 入口的點擊範圍 | 高度、網址 | 手機要點得到 | e2e |
| glossary-page | 由錨點開啟術語並搜尋 | 由錨點開啟與搜尋 | 位置、寬度、搜尋 | 版面只有瀏覽器算得出來 | e2e |

## 既有測試涵蓋（regression guard）

- `/en/glossary` 不含中日韓字元：`tests/e2e/i18n/no-cjk.spec.ts` 加一條
- 首頁中文快照：更新後差異限於入口文字

## Coverage gaps

- 中文說法是否符合台灣球友習慣：須由人確認
- iPhone 實機的注音輸入：須由人確認
