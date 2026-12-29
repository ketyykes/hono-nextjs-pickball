# Proposal: add-rule-changes-page

## Why

USA Pickleball 2027 年版規則書自 [2027 年 1 月 1 日生效](https://usapickleball.org/usap-news/usa-pickleball-releases-the-2027-official-pickleball-rulebook/)。2026 年 12 月下旬，[Selkirk](https://www.selkirk.com/blogs/pickleball-education/2027-usa-pickleball-rulebook-changes-whats-next-in-the-new-year)、[Pickleholic](https://pickleholic.com/learn/2027-rule-changes)、[11 Pickles](https://www.11pickles.com/post/2027-pickleball-rule-changes) 等站都推出「2027 規則改了什麼」，內容多半混著賽事與裁判的規定，沒有找到中文的整理。沒有流量數字，因此不預估效果。

本站的規則內容已依 2027 年版，但沒有說明和去年差在哪。習慣舊規則的球友會不知道自己記的已經過時，例如發球超過 10 秒不再算犯規、沒報分要在對方回發球前喊停。

## What Changes

- 新增 `/rule-changes`：12 條變更並列 2026 與 2027 年的規定，附 2027 年版條號；分成平常打球會遇到的 10 條與有裁判時的 2 條。
- 常見爭議頁與工具總覽頁加入口；新增該頁的分享預覽圖。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：裁判程序、輪椅組與器材規格的變更；還在討論的提案；保留歷年的變更。

## Capabilities

### New Capabilities

- `rule-changes-page`：規則變更頁的內容與入口

### Modified Capabilities

- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（路由清單改為涵蓋每個公開頁，不再逐頁列名）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`app/[locale]/rule-changes/page.tsx`、`data/rule-changes.ts`、`public/share/rule-changes-{zh-TW,en}.jpg`
- **修改**：`app/[locale]/rulings/page.tsx`、`data/tools.ts`、`i18n/{seo,page-metadata,share-images}.ts`、`i18n/share-images.generated.json`、`messages/{zh-TW,en}.json`（`ruleChanges`、`tools.ruleChanges`）、`CLAUDE.md`
- **測試**：新增 `app/[locale]/rule-changes/page.test.tsx`、`tests/e2e/i18n/rule-changes.spec.ts`；更新 `app/sitemap.test.ts`、`app/[locale]/{canonical,layout.metadata}.test.ts`、`app/[locale]/tools/page.test.tsx`、`tests/e2e/i18n/no-cjk.spec.ts`
- **不動**：後端、核心套件、常見爭議頁的判定
