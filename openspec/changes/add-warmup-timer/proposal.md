# Proposal: add-warmup-timer

## Why

打開就能用的單一用途計時頁有穩定的使用量：Semrush 估計 [visualtimer.com](https://www.semrush.com/website/visualtimer.com/overview/) 一個月約 44 萬次造訪、平均停留 8 分 35 秒，[timetimer.com](https://www.semrush.com/website/timetimer.com/overview/) 約 34 萬次（第三方估算）。沒有找到暖身計時頁爆紅的證據，因此不預估效果。

暖身是每次打球都會做的事，適合讓人反覆回來。2026-12-29 以中文搜尋，只找到物理治療師的原則，沒有可以照著做的匹克球暖身步驟。本站目前也沒有暖身內容。

## What Changes

- 新增 `/warmup`：10 個動作、每個 30 秒的倒數，時間到自動換下一個，可暫停、跳過、再做一次；計時中螢幕不熄滅。
- 頁面同時列出全部動作、注意事項與來源。
- 練習菜單頁與工具總覽頁加入口。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：聲音或語音提示（手機靜音與自動播放限制須真機確認）；示意圖或影片；自訂動作與秒數；打完後的伸展；受傷後的復健建議。

## Capabilities

### New Capabilities

- `warmup-timer`：暖身頁的內容、計時與入口

### Modified Capabilities

- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（路由清單）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`app/[locale]/warmup/page.tsx`、`components/warmup/WarmupTimer.tsx`、`lib/warmup/clock.ts`、`data/warmup.ts`
- **修改**：`app/[locale]/drills/page.tsx`、`data/tools.ts`、`i18n/{seo,page-metadata,client-namespaces}.ts`、`messages/{zh-TW,en}.json`（`warmup`、`tools.warmup`）、`CLAUDE.md`
- **測試**：新增 `app/[locale]/warmup/page.test.tsx`、`components/warmup/WarmupTimer.test.tsx`、`lib/warmup/clock.test.ts`、`tests/e2e/i18n/warmup.spec.ts`；更新 `app/sitemap.test.ts`、`app/[locale]/{canonical,layout.metadata}.test.ts`、`app/[locale]/tools/page.test.tsx`、`tests/e2e/i18n/no-cjk.spec.ts`
- **不動**：後端、核心套件、`package.json`、計分板的螢幕常亮
