# Proposal: add-faq-page

## Why

沒打過的人最先問的不是規則細節，而是「一局多久」「要幾個人」「可以穿慢跑鞋嗎」。英文的匹克球網站幾乎每一題都有專文（例如 [JustPaddles](https://www.justpaddles.com/blog/post/pickleball-game-length)、[DUPR](https://www.dupr.com/post/why-is-pickleball-called-pickleball)）；2026-12-29 以中文搜尋，查不到名稱由來與一局多久的答案。沒有流量數字，因此不預估效果。

本站的指南有 13 段長文，工具也多，但沒有一頁能讓完全沒接觸過的人用一分鐘看完重點。

## What Changes

- 新增 `/faq`：認識匹克球、開始打、規則三類共 14 題，每題幾句話答完，細節連到既有頁面。
- 首頁指南開頭與工具總覽頁加入口。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：`FAQPage` 結構化資料（[Google 自 2023 年 8 月起](https://developers.google.com/search/blog/2023/08/howto-faq-changes)只對知名的政府與醫療網站顯示）；站內搜尋；使用者提問；球場地點與費用。

## Capabilities

### New Capabilities

- `faq-page`：新手常見問題頁的內容與入口

### Modified Capabilities

- `pickleball-guide-page`：MODIFIED「首頁的英文語系呈現」（快照的入口清單）
- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（路由清單）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`app/[locale]/faq/page.tsx`、`data/faq.ts`
- **修改**：`app/[locale]/page.tsx`、`data/tools.ts`、`i18n/{seo,page-metadata}.ts`、`messages/{zh-TW,en}.json`（`faq`、`tools.faq`）、`CLAUDE.md`
- **測試**：新增 `app/[locale]/faq/page.test.tsx`、`tests/e2e/i18n/faq.spec.ts`；更新 `app/sitemap.test.ts`、`app/[locale]/{canonical,layout.metadata}.test.ts`、`app/[locale]/tools/page.test.tsx`、首頁快照、`tests/e2e/i18n/no-cjk.spec.ts`
- **不動**：後端、核心套件、`package.json`
