# Proposal: add-tools-overview-page

## Why

這一批新增了十多個頁面，但很難找到：開團文產生器只能從「貼上名單」的對話框進入，隊伍抽籤要先到首頁沒有連結的賽程表頁，輪轉表只在對戰分配沒有球員時出現連結。

以大量單頁工具取得流量的網站都有分類總覽，例如 Omni Calculator（[Ahrefs 估計](https://ahrefs.com/blog/the-free-tools-seo-strategy/)美國自然搜尋約每月 230 萬次）與 TinyWow（[Semrush 估計](https://www.semrush.com/website/tinywow.com/overview/)約 192 萬次造訪）。這些是第三方估計，也沒有數字能證明流量來自總覽頁，因此不預估效果；改善的理由是站內的頁面確實找不到。

## What Changes

- 新增 `/tools`：依用途列出站上所有工具與教學，各附一句說明。
- 首頁兩處加入口：規則速查表連結旁，以及結語的下一步。
- 新增公開頁而忘了列入時，測試會失敗。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：放進導覽列（手機寬度已放滿五個連結）、搜尋、熱門排序、圖示。

## Capabilities

### New Capabilities

- `tools-page`：工具總覽頁的內容與入口

### Modified Capabilities

- `pickleball-guide-page`：MODIFIED「首頁的英文語系呈現」（快照的入口清單）、「結語的下一步入口」（三個改四個）與首頁列印（入口數量）
- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（路由清單）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`app/[locale]/tools/page.tsx`、`data/tools.ts`
- **修改**：`app/[locale]/page.tsx`、`components/guide/Conclusion.tsx`、`i18n/{seo,page-metadata}.ts`、`messages/{zh-TW,en}.json`（`tools`）、`CLAUDE.md`
- **測試**：新增 `app/[locale]/tools/page.test.tsx`、`tests/e2e/i18n/tools.spec.ts`；更新 `tests/e2e/helpers/guide-print.ts`、`app/sitemap.test.ts`、`app/[locale]/{canonical,layout.metadata}.test.ts`、`app/[locale]/page.print.test.tsx`、首頁快照、`components/guide/Conclusion.next-step.test.tsx`、`tests/e2e/i18n/no-cjk.spec.ts`
- **不動**：後端、核心套件、導覽列、`package.json`
