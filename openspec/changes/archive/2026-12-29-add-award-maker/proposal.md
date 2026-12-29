# Proposal: add-award-maker

## Why

球團辦活動，本站已經有隊名靈感、隊伍抽籤與賽程表，只缺最後的頒獎。獎盃商與範本網站都提供匹克球獎狀範本（例如 [TrophyCentral](https://www.trophycentral.com/pickleball-templates.html)），表示確實有人在用；2026-12-29 沒有找到中文的。獎狀網站的流量查不到可靠數字，因此不預估效果。

獎狀會被拍照傳到群組，也是球友看到本站內容的機會。

## What Changes

- 新增 `/award`：12 種獎項任選或自己寫，填得獎人、活動與日期，印成一張。
- 賽程表頁與工具總覽頁加入口；新增該頁的分享預覽圖。
- 臨打告示頁的下拉選單抽成共用元件，行為不變。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：匯出圖片；一次產生多張；上傳標誌或簽名；儲存輸入的內容；在獎狀上印本站網址。

## Capabilities

### New Capabilities

- `award-maker`：獎狀產生器的內容、列印與入口

### Modified Capabilities

- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（路由清單）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`app/[locale]/award/page.tsx`、`components/award/AwardMaker.tsx`、`components/form/SelectField.tsx`、`data/awards.ts`、`public/share/award-{zh-TW,en}.jpg`
- **修改**：`app/globals.css`（列印樣式）、`app/[locale]/tournament/page.tsx`、`components/court-sign/CourtSign.tsx`、`data/tools.ts`、`i18n/{seo,page-metadata,client-namespaces,share-images}.ts`、`i18n/share-images.generated.json`、`messages/{zh-TW,en}.json`（`award`、`tools.award`）、`CLAUDE.md`
- **測試**：新增 `app/[locale]/award/page.test.tsx`、`components/award/AwardMaker.test.tsx`、`tests/e2e/i18n/award.spec.ts`；更新 `app/sitemap.test.ts`、`app/[locale]/{canonical,layout.metadata}.test.ts`、`app/[locale]/tools/page.test.tsx`、`tests/e2e/i18n/no-cjk.spec.ts`
- **不動**：後端、核心套件、`package.json`、其他頁的列印樣式
