# Proposal: add-paddle-size-helper

## Why

球拍的規格多半寫英吋和盎司，台灣的讀者量的是公分和公克。指南寫了量手掌的方法與三個常見尺寸，但讀者量到「10.9 公分」之後，還得自己換算才知道要買哪一個。國外店家（[Pickleball Central](https://pickleballcentral.com/paddle-guide/)、[Academy](https://www.academy.com/expert-advice/how-to-choose-pickleball-paddle)）都有選購指南，沒有找到公制的對照工具；中文也沒有。沒有流量數字，因此不預估效果。

## What Changes

- 新增 `/paddle-size`：輸入手掌長度換成握把尺寸；盎司與公克互換並說明是輕拍、中等或重拍；附尺寸、手掌長度與身高的對照表。
- 首頁規格段落與工具總覽頁加入口；新增該頁的分享預覽圖。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：推薦品牌或型號；拍面形狀與材質的選擇；儲存輸入的數字；用照片量手。

## Capabilities

### New Capabilities

- `paddle-size-helper`：握把與重量換算頁的內容、計算與入口

### Modified Capabilities

- `pickleball-guide-page`：MODIFIED「首頁的英文語系呈現」（快照的入口清單）
- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（路由清單）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`app/[locale]/paddle-size/page.tsx`、`components/paddle-size/{GripSizeHelper,WeightConverter,NumberField}.tsx`、`lib/paddle-size/{grip,weight}.ts`、`public/share/paddle-size-{zh-TW,en}.jpg`
- **修改**：`components/guide/SpecsSection.tsx`、`data/tools.ts`、`i18n/{seo,page-metadata,client-namespaces,share-images}.ts`、`i18n/share-images.generated.json`、`messages/{zh-TW,en}.json`（`paddleSize`、`tools.paddleSize`）、`CLAUDE.md`
- **測試**：新增 `app/[locale]/paddle-size/page.test.tsx`、`components/paddle-size/PaddleSizeHelper.test.tsx`、`lib/paddle-size/{grip,weight}.test.ts`、`tests/e2e/i18n/paddle-size.spec.ts`；更新 `app/sitemap.test.ts`、`app/[locale]/{canonical,layout.metadata}.test.ts`、`app/[locale]/tools/page.test.tsx`、首頁快照、`tests/e2e/i18n/no-cjk.spec.ts`
- **不動**：後端、核心套件、`package.json`、指南的重量表
