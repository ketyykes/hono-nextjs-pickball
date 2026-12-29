# Proposal: add-team-name-ideas

## Why

報名比賽、辦隊際賽或取球團名時都要想名字。名字靈感是穩定的搜尋需求：Semrush 顯示 [fakenamegenerator.com](https://www.semrush.com/website/fakenamegenerator.com/overview/) 的主要關鍵字每月約 133,100 次搜尋（估算）。英文已有多篇匹克球隊名清單（[AOL 175 個](https://www.aol.com/lifestyle/175-funny-clever-pickleball-team-161000405.html)、[Pickleheads](https://pickleheads.com/blog/pickleball-team-names)）與產生器；2026-12-29 以中文搜尋，完全沒有找到匹克球隊名的內容。沒有隊名頁的流量數字，因此不預估效果。

本站的隊伍抽籤要先輸入隊名，正好是需要靈感的時候。

## What Changes

- 新增 `/team-names`：四種風格共 48 個隊名，可隨機抽一個並複製。
- 隊伍抽籤頁與工具總覽頁加入口；頁尾連到隊伍抽籤。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：依關鍵字或球員名字組合隊名；收藏；使用者投稿；把抽到的隊名帶進抽籤頁；分享圖片。

## Capabilities

### New Capabilities

- `team-name-ideas`：隊名靈感頁的內容、抽選與入口

### Modified Capabilities

- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（路由清單）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`app/[locale]/team-names/page.tsx`、`components/team-names/TeamNamePicker.tsx`、`data/team-names.ts`
- **修改**：`app/[locale]/tournament/draw/page.tsx`、`data/tools.ts`、`i18n/{seo,page-metadata}.ts`、`messages/{zh-TW,en}.json`（`teamNames`、`tools.teamNames`）、`CLAUDE.md`
- **測試**：新增 `app/[locale]/team-names/page.test.tsx`、`components/team-names/TeamNamePicker.test.tsx`、`tests/e2e/i18n/team-names.spec.ts`；更新 `app/sitemap.test.ts`、`app/[locale]/{canonical,layout.metadata}.test.ts`、`app/[locale]/tools/page.test.tsx`、`tests/e2e/i18n/no-cjk.spec.ts`
- **不動**：後端、核心套件、`package.json`、抽籤的邏輯
