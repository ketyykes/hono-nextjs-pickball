# Proposal: add-king-of-the-court

## Why

King of the Court（贏的往上一面場、輸的往下一面場）是國外球聚常見的打法，2026-12-29 搜尋時，[Pickleball.com](https://pickleball.com/docs/en/article/how-to-run-king-of-the-court-in-game-maker.html)、[R2 Sports](https://www.r2sports.com/site/r2kingCourt.asp) 與球聚活動頁都有。本站有輪轉表、對戰分配、賽程表與臨打的兩種輪替，沒有這一種。沒有流量數字，因此不預估效果。

## What Changes

- 新增 `/king-of-the-court`：怎麼開始的六個步驟、打完往哪裡走的對照表、三種常見狀況。
- 雙打輪轉表頁尾與工具總覽頁加入口；新增該頁的分享預覽圖。
- 站上中文字型補上新文案用到的 2 個字。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：輸入名單自動換場地；計分或計時（可用既有的計分板）；記錄歷次名次。

## Capabilities

### New Capabilities

- `king-of-the-court-page`：升降場玩法頁的內容與入口

### Modified Capabilities

（無）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`app/[locale]/king-of-the-court/page.tsx`、`public/share/king-of-the-court-{zh-TW,en}.jpg`
- **修改**：`app/[locale]/rotation/page.tsx`、`data/tools.ts`、`i18n/{seo,page-metadata,share-images}.ts`、`i18n/share-images.generated.json`、`messages/{zh-TW,en}.json`（`kingCourt`、`tools.kingCourt`）、`app/site-fonts/{noto-sans-tc-site.woff2,site-fonts.css}`、`CLAUDE.md`
- **測試**：新增 `app/[locale]/king-of-the-court/page.test.tsx`、`tests/e2e/i18n/king-of-the-court.spec.ts`；更新 `app/sitemap.test.ts`、`app/[locale]/{canonical,layout.metadata}.test.ts`、`app/[locale]/tools/page.test.tsx`、`tests/e2e/i18n/no-cjk.spec.ts`
- **不動**：輪轉表本身、對戰分配、後端
