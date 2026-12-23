# Proposal: add-practice-drills

## Why

指南教了規則、術語與好習慣，也有實力分級表，但看完之後「接下來要練什麼」沒有答案。約不到人、只有兩個人或等場地時，新手通常只能亂打。

第 10 輪研究（2026-12-23，只讀搜尋摘要）看的是「選條件就直接給動作」的網站：[MuscleWiki](https://www.semrush.com/website/musclewiki.com/overview/) 選部位就列出動作，Semrush 估算 2025 年 12 月約 135 萬次造訪、66% 為直接造訪。這是健身網站的數字，不代表匹克球有同樣需求；查不到匹克球練習的搜尋量，因此不預估流量。中文搜尋一次，只找到零散的對牆練習，沒有找到依人數整理的菜單。

## What Changes

- 新增 `/drills`「練習菜單」：9 個練習依人數分成一人、兩人、四人三份，每份合計 30 分鐘；每個練習寫明練什麼、站位、做法、過關標準與加難方式。
- 首頁「好習慣」段落加一個入口，列印時不顯示。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：影片或動畫、記錄練習成績、計時器、依程度篩選、三人的練習、列印版面。

## Capabilities

### New Capabilities

- `practice-drills`：練習菜單頁的內容與入口

### Modified Capabilities

- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（加入本頁）
- `pickleball-guide-page`：MODIFIED「首頁的英文語系呈現」（中文首頁允許的差異加上本頁入口）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`app/[locale]/drills/page.tsx`、`data/drills.ts`
- **修改**：`components/guide/PlayHabitsSection.tsx`、`i18n/{seo,page-metadata}.ts`、`messages/{zh-TW,en}.json`（`drills` 70 個 key）、`CLAUDE.md`
- **測試**：新增 1 個單元測試檔；`canonical`、`layout.metadata`、`sitemap` 與 `no-cjk` 的清單各加一筆；首頁中文快照更新
- **不動**：後端、核心套件、`i18n/client-namespaces.ts`、`package.json`
