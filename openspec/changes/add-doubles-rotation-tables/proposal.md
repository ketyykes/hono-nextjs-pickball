# Proposal: add-doubles-rotation-tables

## Why

一群固定的人打雙打，最常問的是「怎麼輪才公平、又能跟每個人搭檔」。站內的對戰分配能做到，但要先輸入名字；很多人只想要一張表。

這類需求有現成的例子：MiniWebtool 的[循環賽產生器](https://miniwebtool.com/zh-tw/%E5%BE%AA%E7%92%B0%E8%B3%BD%E8%B3%BD%E7%A8%8B%E7%94%A2%E7%94%9F%E5%99%A8/)有匹克球專段，以表格回答各人數的輪數（Semrush 估算全站 2026-11 約 214 萬次造訪，不是單頁流量）。沒有查證中文搜尋量，不預估流量。

## What Changes

- 新增公開頁 `/rotation`（中英各一）：5 至 16 人、共 15 張雙打輪轉表，以號碼代表球員。
- 每張表：搭檔不重複；打到任何一輪停下來，上場數最多差 1 場；寫明同一對手最多遇到幾次、有沒有人不會同場。
- 展開需要的表再按列印，只印那一張，附手寫名字的格線。
- 對戰頁沒有可出場參賽者時，多一個連到輪轉表的連結；輪轉表頁尾連回對戰分配。

沒有 **BREAKING** 變更，不新增相依。

不做：單打、淘汰賽、名次計算、強度平衡；把輪轉表匯入對戰分配；自訂輪數；為每個人數各開一頁；導覽列項目。頁面不宣稱是最佳排法，只寫實際統計的數字。

## Capabilities

### New Capabilities

- `doubles-rotation`：輪轉表的品質、頁面、列印與入口

### Modified Capabilities

- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（路由清單加雙打輪轉表）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`data/rotation/tables.ts`、`lib/rotation/summary.ts`、`app/[locale]/rotation/page.tsx`
- **修改**：`components/matchmaker/EmptyStage.tsx`（連結）、`app/globals.css`（列印）、`i18n/{seo,page-metadata}.ts`、`messages/{zh-TW,en}.json`（`rotation` 20 個 key、`matchStage.emptyStage.rotationLink`）、`CLAUDE.md`
- **測試**：新增 5 個單元測試檔（12 個 it）、1 個 E2E 檔；修改 4 個既有測試檔（逐項列在 design）
- **不動**：後端、核心套件（含既有分配引擎）、`i18n/client-namespaces.ts`、`package.json`
- **順序**：排在 `add-live-board-my-status` 之後；列印按鈕沿用 `add-rules-cheatsheet` 的 `PrintButton`
