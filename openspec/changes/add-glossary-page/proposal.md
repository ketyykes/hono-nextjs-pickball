# Proposal: add-glossary-page

## Why

首頁只介紹 10 個擊球術語。看英文轉播或和外國球友打球時會聽到 Erne、stacking、side out、pickled，站上查不到。

第 13 輪研究（2026-12-24）看的是術語表型網站。[AIOSEO 的案例](https://aioseo.com/trends/wagering-terms-seo-case-study/)稱一個博弈術語站三個月內由每月 3.2K 增至 42.1K 次造訪；[Growth Memo](https://www.growth-memo.com/p/how-to-drive-millions-of-sessions-with-glossaries) 稱 Mayo Clinic 的術語表約佔自然流量一半。兩者都是廠商或電子報的單一案例，只讀了搜尋摘要，不能證明做了就會成長，因此不預估流量。中文搜尋一次，只找到一份中國的學習筆記，沒有找到台灣用語的中英對照。

## What Changes

- 新增 `/glossary`「匹克球術語表」：四類 47 個詞，中英對照，可搜尋，每個詞有固定錨點。
- 首頁擊球術語段落加一個入口，列印時不顯示。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：每個詞一頁（內容太薄）、發音、影片、單詞分享按鈕、解釋全文搜尋、改動首頁既有的 10 個術語。

## Capabilities

### New Capabilities

- `glossary-page`：術語表頁的內容、搜尋與入口

### Modified Capabilities

- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（加入本頁）
- `pickleball-guide-page`：MODIFIED「首頁的英文語系呈現」（中文首頁允許的差異加上本頁入口）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`app/[locale]/glossary/page.tsx`、`components/glossary/GlossaryBrowser.tsx`、`data/glossary.ts`
- **修改**：`components/guide/ShotTermsSection.tsx`、`i18n/{seo,page-metadata}.ts`、`messages/{zh-TW,en}.json`（`glossary`）、`CLAUDE.md`
- **測試**：新增 2 個單元測試檔與 `tests/e2e/i18n/glossary.spec.ts`；`canonical`、`layout.metadata`、`sitemap` 與 `no-cjk` 的清單各加一筆；首頁中文快照更新
- **不動**：後端、核心套件、`i18n/client-namespaces.ts`、`package.json`
