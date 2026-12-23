# Proposal: add-tournament-team-draw

## Why

賽程表頁寫著「不想排實力就用抽籤」，卻沒有抽籤的工具：主揪要自己抽號，再把表上的號碼換成隊名貼進群組。

第 9 輪研究（2026-12-23）看了 [Wheel of Names](https://tr.semrush.com/website/wheelofnames.com/overview)：Semrush 估算 2026 年 11 月約 3,099 萬次造訪。它的 [FAQ](https://wheelofnames.com/faq) 說明名單留在裝置上、使用瀏覽器的密碼學亂數。這個流量涵蓋課堂、直播等所有用途，不能當作匹克球的需求；本站只取「大家一起看著抽、名單留在裝置上」的做法。

## What Changes

- 新增 `/tournament/draw`「隊伍抽籤」：一行一隊，選循環賽或單淘汰，抽出號碼並以隊名列出全部對戰，可分享成文字。
- 畫面與分享文字都寫出這是第幾次抽籤，重抽看得出來。
- 比賽賽程表頁加一個入口，列印時不顯示。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：轉盤動畫、種子保護、分組預賽、把隊名填進可列印的賽程表、記比分與晉級、結果的分享連結。`add-tournament-schedules` 當時不收隊名；本頁只收隊名並輸出文字，賽程表頁仍以號碼代表隊伍。

## Capabilities

### New Capabilities

- `tournament-team-draw`：隊名整理、抽籤、對戰文字、分享與保存

### Modified Capabilities

- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（加入本頁）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`app/[locale]/tournament/draw/{page,TeamDrawClient}.tsx`、`components/tournament/TeamDraw.tsx`、`lib/tournament/{draw,draw-storage}.ts`
- **修改**：`app/[locale]/tournament/page.tsx`（入口；輪次名稱常數移到 `lib/tournament/schedule.ts`）、`i18n/{seo,page-metadata,client-namespaces}.ts`、`messages/{zh-TW,en}.json`（`tournamentDraw` 22 個 key）、`CLAUDE.md`
- **測試**：新增 4 個單元測試檔、1 個 E2E 檔；`canonical`、`layout.metadata`、`sitemap` 與 `no-cjk` 的清單各加一筆
- **不動**：後端、核心套件、賽程演算法與列印、`package.json`
