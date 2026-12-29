# Proposal: add-open-play-bingo

## Why

臨打有不少時間在等上場。賓果是大家都會、不用解釋的聚會遊戲：[BingoBaker](https://bingobaker.com/view/6130276) 上有多張網友自製的匹克球賓果，Etsy 也有付費的印刷版，內容多半只是術語；2026-12-29 沒有找到以臨打情境為題材、打開就能玩的版本。賓果卡網站的造訪數查不到可靠數字，因此不預估效果。

選它是因為一個人打開就會想傳給整群人：每個人的卡都不同，要有對手才好玩。不需登入，也不需資料庫。

## What Changes

- 新增 `/bingo`：從 24 件臨打常見的事抽 16 件，排成四乘四的卡；點格子做記號，連成一線時告知。
- 每次打開都是同一張卡，可清除記號或換一張，按錯可以復原；可把這一頁傳給球友。
- 第一次去臨打頁與工具總覽頁加入口。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：多人連線或確認誰先贏；自訂題目；列印；用連結指定同一張卡；針對個人球技的題目。

## Capabilities

### New Capabilities

- `open-play-bingo`：賓果卡的內容、記號、保存、分享與入口

### Modified Capabilities

- `open-play-page`：MODIFIED「第一次去臨打頁的內容」（頁尾連結）
- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（路由清單）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`app/[locale]/bingo/{page,BingoClient}.tsx`、`components/bingo/BingoCard.tsx`、`lib/bingo/{card,storage}.ts`、`data/bingo.ts`
- **修改**：`app/[locale]/open-play/page.tsx`、`data/tools.ts`、`i18n/{seo,page-metadata,client-namespaces}.ts`、`messages/{zh-TW,en}.json`（`bingo`、`tools.bingo`）、`CLAUDE.md`
- **測試**：新增 `app/[locale]/bingo/page.test.tsx`、`components/bingo/BingoCard.test.tsx`、`lib/bingo/{card,storage}.test.ts`、`tests/e2e/i18n/bingo.spec.ts`；更新 `app/sitemap.test.ts`、`app/[locale]/{canonical,layout.metadata}.test.ts`、`app/[locale]/{open-play,tools}/page.test.tsx`、`tests/e2e/i18n/{no-cjk,open-play}.spec.ts`
- **不動**：後端、核心套件、`package.json`
