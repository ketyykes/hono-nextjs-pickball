# Proposal: add-open-play-guide

## Why

一個人第一次去打球，最困惑的通常不是規則，而是怎麼排隊、什麼時候下場。英文的匹克球大站都有這類教學（[The Dink](https://www.thedinkpickleball.com/the-ultimate-guide-to-navigating-open-play-pickleball/)、[Pickleball.com](https://pickleball.com/learn/pickleball-etiquette-how-to-keep-the-fun-going-for-everyone)、[Paddletek](https://paddletek.com/blogs/news/pickleball-etiquette)），2026-12-24 以中文搜尋沒有找到講排拍與輪替的文章。沒有找到流量數字，因此不預估效果。

本站指南的「該做與不該做」只講打法，術語表只有「臨打」「排拍」各一句。

## What Changes

- 新增 `/open-play`：依出發前、排隊、上場、打完四個階段，寫出常見的做法。
- 首頁「該做與不該做」段落與工具總覽頁加入口。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：各球場的實際規定或球場清單；圖片；禮儀測驗；評論個別打法是否失禮。

## Capabilities

### New Capabilities

- `open-play-page`：第一次去臨打頁的內容與入口

### Modified Capabilities

- `pickleball-guide-page`：MODIFIED「首頁的英文語系呈現」（快照的入口清單）
- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（路由清單）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`app/[locale]/open-play/page.tsx`、`data/open-play.ts`
- **修改**：`components/guide/PlayHabitsSection.tsx`、`data/tools.ts`、`i18n/{seo,page-metadata}.ts`、`messages/{zh-TW,en}.json`（`openPlay`、`tools.openPlay`）、`CLAUDE.md`
- **測試**：新增 `app/[locale]/open-play/page.test.tsx`、`tests/e2e/i18n/open-play.spec.ts`；更新 `app/sitemap.test.ts`、`app/[locale]/{canonical,layout.metadata}.test.ts`、`app/[locale]/tools/page.test.tsx`、首頁快照、`tests/e2e/i18n/no-cjk.spec.ts`
- **不動**：後端、核心套件、`package.json`
