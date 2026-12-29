# Proposal: add-court-sign-maker

## Why

臨打最常重複解釋的是「怎麼排隊、打完誰下場」。國外的市府與場館多半在現場貼一張告示，例如 [San Mateo 的四上四下告示](https://cityofsanmateo.org/DocumentCenter/View/96531)、[Sandy Springs 的臨打規則](https://www.sandyspringsga.gov/pickleball-open-play-rules/)；USA Pickleball 的推廣手冊也附了範例告示。2026-12-29 以中文搜尋，沒有找到可以直接用的臨打告示。沒有這類頁面的流量數字，因此不預估效果。

貼在場邊的紙每天都有人看到。告示附上 QR code，第一次來的人掃了就到本站的「第一次去臨打」，這是線下帶人進站的方式。

## What Changes

- 新增 `/court-sign`：選換人方式、連打上限與一局幾分，可加一行補充，印成一張 A4 或 Letter。
- 開團文產生器頁與工具總覽頁加入口。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：自由編輯每一條文字；上傳球館標誌；匯出圖片；中英並列的告示；保存上次的選項。

## Capabilities

### New Capabilities

- `court-sign`：臨打告示的內容、列印與入口

### Modified Capabilities

- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（路由清單）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`app/[locale]/court-sign/page.tsx`、`components/court-sign/CourtSign.tsx`
- **修改**：`app/globals.css`（列印樣式）、`app/[locale]/signup-post/page.tsx`、`data/tools.ts`、`i18n/{seo,page-metadata,client-namespaces}.ts`、`messages/{zh-TW,en}.json`（`courtSign`、`tools.courtSign`）、`CLAUDE.md`
- **測試**：新增 `app/[locale]/court-sign/page.test.tsx`、`components/court-sign/CourtSign.test.tsx`、`tests/e2e/i18n/court-sign.spec.ts`；更新 `app/sitemap.test.ts`、`app/[locale]/{canonical,layout.metadata}.test.ts`、`app/[locale]/tools/page.test.tsx`、`tests/e2e/i18n/no-cjk.spec.ts`
- **不動**：後端、核心套件、`package.json`、其他頁的列印樣式
