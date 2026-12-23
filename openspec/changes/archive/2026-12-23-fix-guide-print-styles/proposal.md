# Proposal: fix-guide-print-styles

## Why

直接列印首頁時，指南內容是空白的：13 段指南與三個章節分隔要捲動到才淡入，列印時全部停在透明。撰寫提案時以本機建置產物在 Chromium 實際輸出 A4 PDF，中文版 16 頁裡有 14 頁只有重複的導覽列，英文版 18 頁同樣空白；13 段的不透明度都是 0。教練與團主想印規則貼在球場時會得到白紙。之後的規則速查表也要用到同一組列印規則。

參考型網站多半提供可用的列印版，例如 RecipeTin Eats 的食譜頁（<https://www.recipetineats.com/butter-chicken/>）。這只說明列印是合理的使用方式；本站沒有列印次數的統計，不推估使用量。

## What Changes

- **段落列印得出來**：不捲動直接列印，13 段指南與三個章節分隔都以不透明、無位移的狀態印出。
- **不印導覽與操作**：首頁列印時隱藏全站導覽列、目錄列、首屏裝飾（光暈、透視場地、浮球、向下箭頭）、「進入完整體驗」入口與結語的三個下一步入口；首屏不再佔滿第一頁。
- **深底改白底深字**：首屏、結語、深色重點框（`HighlightBox`）與比較表表頭改為白底深色字。瀏覽器預設不印背景色，這些白字與螢光綠字原本會變得很淡。球場示意圖保留綠底，圖外框的白字才讀得到。
- **區塊不跨頁切斷**：提示卡、迷思對照、品牌卡、重點框、表格列、清單項目、球場圖不切成兩半；標題不會單獨留在頁尾（品牌卡的格線在列印時改為可換行的 flex，否則 Chromium 會讓標題落單）。
- 規則集中在 `nextjs-pickball/app/globals.css` 的 `@media print`，以 `data-print` 屬性選取，沿用既有慣例。
- 沒有新增或修改任何文案；不新增相依；沒有 **BREAKING** 變更。

不做：列印按鈕、頁碼、頁首頁尾、紙張大小設定；螢幕上的動畫與版面；互動體驗、測驗、計分板的列印；修正 JavaScript 載入失敗時螢幕上段落仍透明的問題；為了減少頁數而縮小間距。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `pickleball-guide-page`：ADDED「首頁指南的列印呈現」「首頁指南列印時的配色與分頁」

`visual-export` 不需 delta：「列印樣式集中於 `globals.css` 並以 `data-print` 選取」照樣遵守，對戰分配頁的列印規則一條都不改。

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **產品程式碼**（15 檔）：`app/globals.css`、`app/[locale]/page.tsx`、`components/guide/{Hero,HeroTourCta,TocBar,PartDivider,CourtDiagram,BrandsSection,Conclusion}.tsx`、`components/guide/shared/{Section,TipCard,MythRow,HighlightBox,BrandCard,ComparisonTable}.tsx`（元件只加 `data-print` 屬性）
- **測試**（新增 5 檔）：`app/[locale]/page.print.test.tsx`、`app/globals.guide-print.test.tsx`、`tests/e2e/specs/guide-print.spec.ts`、`tests/e2e/i18n/guide-print.spec.ts`、共用 helper `tests/e2e/helpers/guide-print.ts`
- **既有測試**（授權修改 1 檔）：`tests/e2e/specs/visual-export.spec.ts` 的「非 matchmaker 路由的全站導覽不受列印樣式影響」。它現在以首頁當例子，斷言列印時導覽列**可見**，與本 change 的目標相反，改以 `/quiz` 為例；斷言與測試名稱不變
- **文件**：`CLAUDE.md` 首頁一項加一句列印標記的說明
- **不動**：後端、核心套件、資料庫、翻譯檔、`package.json`、部署設定、`components/matchmaker/**`
- **順序**：排在 `add-next-step-and-live-share-entry` 之後（結語的下一步入口由它加入）與 `add-share-preview-and-search-metadata` 之後（它也改 `app/[locale]/page.tsx`，但只動 `generateMetadata`；本 change 只在根 `<div>` 加屬性）。其餘先合併的 change 不改上列產品檔與列印規則；`CLAUDE.md` 會同檔不同段，以合併後的內容為底。未合併的分支 `change/site-editorial-redesign` 改了同一批元件，日後合併時要重新套用列印標記
