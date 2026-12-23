# Proposal: add-rules-cheatsheet

## Why

讀過指南的人上場前想快速複習，現在只能重看首頁約 25 個手機螢幕高的長文。教練與球館也常需要一張能貼在場邊的規則。

「一頁規則」是常見的需求形式：USA Pickleball 有[官方規則摘要](https://usapickleball.org/what-is-pickleball/official-rules/rules-summary/)並提供 PDF，[The Dink](https://www.thedinkpickleball.com/the-pickleball-rules-cheat-sheet-every-player-should-know/) 與 [Dummies](https://www.dummies.com/article/pickleball-for-dummies-cheat-sheet-295057) 都有速查表，多所大學與社區中心也各自做了一頁 PDF（2026-12-23 搜尋結果）。跨領域的例子是 CSS-Tricks 的 Flexbox 圖解頁，站方[自述](https://css-tricks.com/thank-you-2021-edition/) 2021 年全站 8,800 萬次瀏覽中該頁占 670 萬。以上都沒有中文匹克球的搜尋量數字，不預估流量。

## What Changes

- 新增公開頁 `/cheatsheet`（中英各一）：球場、發球、計分與報分、雙彈跳規則、廚房、常見犯規、擊球術語七個區塊，手機單欄、桌機兩欄。
- 每個區塊附「完整說明」連結，回到首頁指南的對應段落。
- 「列印」按鈕；印出來是一張紙（A4 與 Letter），標題旁有本頁網址與 QR code，貼在場邊時掃描就能打開。
- 首頁指南第一段之前加一個入口連結。

內容全部濃縮自站內已查核的指南，不新增規則說法。沒有 **BREAKING** 變更，不新增相依。

不做：拆分首頁指南、球場示意圖（縮到能放進一張紙時標籤已看不清楚）、站內搜尋、單條規則頁、PDF 下載、導覽列項目、計分板內的入口。

## Capabilities

### New Capabilities

- `rules-cheatsheet`：速查表的內容、版面、列印與入口目的地

### Modified Capabilities

- `pickleball-guide-page`：ADDED「首頁前往規則速查表的入口」；MODIFIED「首頁的英文語系呈現」（中文逐字不變的例外加上此入口）
- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（路由清單加規則速查表）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`app/[locale]/cheatsheet/page.tsx`、`components/cheatsheet/{PrintButton,PageQrCode}.tsx`
- **修改**：`app/[locale]/page.tsx`（入口）、`app/globals.css`（列印）、`i18n/{seo,page-metadata}.ts`、`messages/{zh-TW,en}.json`（`cheatsheet` 42 個 key）、`CLAUDE.md`
- **測試**：新增 5 個單元測試檔（10 個 it）、1 個 E2E 檔；修改 4 個既有測試檔與首頁中文快照（逐項列在 design）
- **不動**：後端、核心套件、資料庫、`i18n/client-namespaces.ts`（文案由伺服器元件渲染）、`package.json`、部署設定
- **順序**：排在 `add-score-call-drill` 之後（同樣修改公開頁清單、首頁快照與 i18n 路由清單）
