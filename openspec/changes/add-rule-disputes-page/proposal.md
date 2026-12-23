# Proposal: add-rule-disputes-page

## Why

沒有裁判的球局常為一球爭執：有沒有壓線、球打到手算不算、對手說沒踩廚房。站上的指南與速查表教的是基本規則，沒有寫「誰有權喊出界」「搭檔說法不同怎麼辦」「球打到握拍的手」這類判定，也沒有能直接貼到群組的單條答案。

第 9 輪研究（2026-12-23）找到同樣用途的 [unorules.com](https://www.semrush.com/website/unorules.com/overview/)（Semrush 估算 2026 年 11 月約 14.8 萬次造訪，每次 1.58 頁）。沒有證據說明其中多少人是為了平息爭論，也查不到中文搜尋量，因此不預估本頁流量，價值放在球場當下與群組裡能直接用。

[USA Pickleball 2027 年版規則書](https://usapickleball.org/wp-content/uploads/usa-pickleball-official-rulebook-2027.pdf)已公布；收錄的判定都與 2026、2027 兩版原文逐條核對，答案在兩版都成立；期限與條號以 2027 版為準。

## What Changes

- 新增 `/rulings`「這球怎麼判」：11 條常見爭議，每條依序為問題、答案、理由、規則條號，各有錨點與分享鈕。
- 首頁犯規段落與規則速查表的常見犯規各加一個入口，列印時不顯示。
- 指南與速查表的「被球打到」補上「握拍的手除外」，與新頁一致。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：站內搜尋、投票或留言、單條獨立頁、需要裁判判斷的題目（干擾、動量何時結束）、加題到測驗題庫（會改變每日挑戰的題目）、「沒報分就發球」這一條（站上現有說法待使用者決定）。

## Capabilities

### New Capabilities

- `rule-disputes`：常見爭議頁的內容、條號、錨點與分享、入口

### Modified Capabilities

- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（加入本頁）
- `pickleball-guide-page`：MODIFIED「首頁的英文語系呈現」（中文首頁允許的差異加上本頁入口與「握拍的手除外」）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`app/[locale]/rulings/page.tsx`、`components/rulings/ShareRulingButton.tsx`、`data/rulings.ts`
- **修改**：`components/guide/FoulsSection.tsx`、`app/[locale]/cheatsheet/page.tsx`、`i18n/{seo,page-metadata}.ts`、`messages/{zh-TW,en}.json`（`rulings` 50 個 key，另改 2 個 key）、`CLAUDE.md`
- **測試**：新增 3 個單元測試檔、1 個 E2E 檔；`canonical`、`layout.metadata`、`sitemap` 與 `no-cjk` 的清單各加一筆；`cheatsheet/page.test.tsx` 的連結檢查略過新入口；首頁中文快照更新
- **不動**：後端、核心套件、測驗題庫、`i18n/client-namespaces.ts`、`package.json`
