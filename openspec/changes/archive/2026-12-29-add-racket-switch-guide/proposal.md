# Proposal: add-racket-switch-guide

## Why

台灣很多人是先打過羽球、網球或桌球，才來打匹克球。他們要找的不是完整規則，而是「跟我原本打的差在哪裡、哪些習慣要改」。比較型內容有穩定的搜尋需求：[versus.com](https://www.semrush.com/website/versus.com/overview/) 2025 年 10 月約 2,485 萬次造訪，約三分之二來自 Google 自然搜尋（Semrush 估算）。英文大站都有網球轉匹克球的教學；2026-12-29 以中文搜尋，沒有找到有系統的整理。沒有這類頁面的流量數字，因此不預估本站效果。

本站只有首頁一張場地尺寸比較表。

## What Changes

- 新增 `/from-other-sports`：羽球、網球、桌球各一段，列出規則差異表、用得上的底子與要改的習慣。
- 首頁「場地與球網」的比較表之後，以及工具總覽頁，加入口。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：壁球、板網球等其他項目；球拍挑選；判斷哪一種球比較難或比較好；受傷預防的醫療建議。

## Capabilities

### New Capabilities

- `racket-switch-guide`：從其他球類轉打匹克球頁的內容與入口

### Modified Capabilities

- `pickleball-guide-page`：MODIFIED「首頁的英文語系呈現」（快照的入口清單）
- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（路由清單）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`app/[locale]/from-other-sports/page.tsx`、`data/racket-switch.ts`
- **修改**：`components/guide/CourtSection.tsx`、`data/tools.ts`、`i18n/{seo,page-metadata}.ts`、`messages/{zh-TW,en}.json`（`racketSwitch`、`tools.racketSwitch`）、`CLAUDE.md`
- **測試**：新增 `app/[locale]/from-other-sports/page.test.tsx`、`tests/e2e/i18n/from-other-sports.spec.ts`；更新 `app/sitemap.test.ts`、`app/[locale]/{canonical,layout.metadata}.test.ts`、`app/[locale]/tools/page.test.tsx`、首頁快照、`tests/e2e/i18n/no-cjk.spec.ts`
- **不動**：後端、核心套件、`package.json`
