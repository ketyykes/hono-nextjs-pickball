# Test Plan: add-court-sign-maker

> 路徑皆在 `nextjs-pickball/` 下。兩個新測試檔為整檔載入失敗的真紅燈，工具總覽為執行失敗；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| court-sign | 預設為四上四下、打到 11 分，附網址與 QR code | 預設內容 | 六條文字 | 主要內容 | component |
| court-sign | 改選贏的留場、局數與分數時，告示跟著改 | 改變選項 | 文字 | 主要行為 | component |
| court-sign | 有填補充時顯示在告示上，只有空白時不顯示 | 補充 | 文字、上限 | 邊界 | component |
| court-sign | 列印時只留下告示 | 列印的範圍 | 屬性 | 列印 | component |
| court-sign | 英文語系沒有中文 | 英文版 | 文字 | 語系 | component |
| court-sign | 告示上的網址與 QR code 指向該語系的第一次去臨打頁 | 告示上的網址 | 網址 | 帶人進站 | unit |
| court-sign | 頁面有自己的標題、描述與主要網址 | 頁面的標題與主要網址 | metadata | 搜尋 | unit |
| court-sign | 開團文產生器頁有前往這一頁的連結 | 入口 | 連結 | 入口 | unit |
| court-sign | 依分類列出每一項工具的名稱、說明與連結 | 入口 | 清單 | 入口 | unit |
| court-sign | 由開團文產生器頁進入，內容最多時也印成一頁 | 印成一頁 | 頁數、可見範圍 | 真實列印 | e2e |

## Coverage gaps

- 手機與實體印表機的輸出：須由人確認
- QR code 能否被手機掃描：E2E 不解碼，與速查表使用同一個元件
