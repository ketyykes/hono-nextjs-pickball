## ADDED Requirements

### Requirement: 首頁列印時球場示意圖的大小

列印首頁時，球場示意圖 SHALL 限制高度，讓它能與前後內容放在同一頁，SHALL NOT 獨佔一整張紙。螢幕上的大小 SHALL NOT 因此改變。

#### Scenario: 列印規則限制球場圖高度

- **WHEN** 讀取 `globals.css` 的 `@media print` 區塊
- **THEN** `guide-figure` 內的 `svg` 宣告 `max-height: 150mm`，`guide-figure` 的 `margin-block` 與 `padding-block` 皆為 `1.5rem`
- **驗收**：`nextjs-pickball/app/globals.guide-print.test.tsx`，it 名稱「球場圖列印時限制高度，不獨佔一頁」

#### Scenario: 實際輸出

- **WHEN** 以 A4 與 Letter、邊界 1cm 輸出 `/` 與 `/en` 的 PDF
- **THEN** 球場示意圖所在的頁面同時有其他內容
- **驗收**：tasks.md 目視紀錄
