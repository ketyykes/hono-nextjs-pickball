# Proposal: add-tournament-schedules

## Why

站內能幫一群人輪流換搭檔（對戰分配、雙打輪轉表），但固定搭檔、想分出名次的小比賽沒有可用的東西。主揪現在得自己畫循環賽或單淘汰的表。

已有網站以這類表格為主要服務。第 7 輪研究（2026-12-23）查到兩個以「免登入、可列印」為主的賽程表網站：

- [printyourbrackets.com](https://tr.semrush.com/website/printyourbrackets.com/overview)：Semrush 估算每月約 38 萬至 50 萬次造訪（一至三月，年份未確認）
- [score7.io](https://cw.semrush.com/website/score7.io/overview)：Semrush 估算 2025-10 約 25.8 萬次造訪

兩者皆為第三方估算值、只讀到搜尋摘要，且涵蓋各種運動。中文搜尋沒有找到專為匹克球做的賽程表頁；[MiniWebtool 的循環賽產生器](https://miniwebtool.com/zh-tw/%E5%BE%AA%E7%92%B0%E8%B3%BD%E8%B3%BD%E7%A8%8B%E7%94%A2%E7%94%9F%E5%99%A8/)有提到匹克球。沒有查證中文搜尋量，不預估流量。

## What Changes

- 新增公開頁 `/tournament`（中英各一），以號碼代表隊伍：
  - 循環賽：3 至 8 隊，共 6 張
  - 單淘汰：4 至 16 隊，共 13 張，隊數不足時由號碼小的隊伍輪空
- 展開需要的表再按列印，只印那一張，附填隊名與比分的欄位；循環賽另附名次表。
- 雙打輪轉表頁尾多一個連到賽程表的入口。

沒有 **BREAKING** 變更，不新增相依。

不做：輸入隊名與比分、自動晉級、線上分享賽程、雙敗淘汰、分組預賽、安排場地與時間；不寫官方的同分判定順序（各賽事不同，頁面請主揪先說好）。導覽列不加項目。

## Capabilities

### New Capabilities

- `tournament-schedules`：賽程的正確性、頁面與列印

### Modified Capabilities

- `doubles-rotation`：ADDED「雙打輪轉表前往賽程表的入口」
- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（路由清單加比賽賽程表）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`lib/tournament/schedule.ts`、`app/[locale]/tournament/page.tsx`
- **修改**：`app/[locale]/rotation/page.tsx`（頁尾連結）、`app/globals.css`（列印）、`i18n/{seo,page-metadata}.ts`、`messages/{zh-TW,en}.json`（`tournament` 28 個 key、`rotation` 2 個 key）、`CLAUDE.md`
- **測試**：新增 4 個單元測試檔、1 個 E2E 檔；修改 4 個既有測試檔（逐項列在 design D5）
- **不動**：後端、核心套件、`i18n/client-namespaces.ts`、`package.json`、`data/rotation/tables.ts`
- **順序**：排在 `fix-rotation-footer-link-crash` 之後（共用頁尾按鈕元件）；列印沿用輪轉表的標記與 `PrintButton`
