# Proposal: fix-tour-caption-edge-and-print-court

## Why

上一批驗收時記下兩個版面問題，這次以正式建置重新量過：

| 問題 | 量測（2026-12-23，`pre-develop` 的正式建置） |
|---|---|
| 互動體驗廚房段落的說明文字貼到螢幕邊緣 | 文字離螢幕側邊的最小距離：英文 375 寬 0.3px、390 寬 7.8px、430 寬 8.6px；中文 375 寬 5.5px、390 寬 13px |
| 首頁列印時球場示意圖佔滿一整張紙，前一頁大半空白 | A4 與 Letter、中文與英文四份輸出都如此；總頁數 16、17、18、20 |

第一個問題的原因：段落容器的左右內距寫成 `max-[375px]:px-4`，在 Tailwind 是「寬度小於 375px」，375px 以上就沒有內距；標題先前已另外補上，說明文字沒有。

## What Changes

- 廚房段落的說明文字在 375～767px 寬加上與標題相同的左右內距。
- 列印首頁時球場示意圖的高度上限為 150mm，外框的上下留白一併縮小。英文 Letter 的前文較長，圖仍在下一頁，但不再獨佔（design D2）。

沒有新增文案、相依或 **BREAKING** 變更。螢幕上的球場示意圖不變。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `tour-experience`：ADDED「廚房段落的說明文字與螢幕邊緣保持距離」；MODIFIED「互動體驗在 320px 寬不裁切、不與跳過按鈕重疊」（只把這次新增的 class 列入「375px 以上的版面不變」的例外）
- `pickleball-guide-page`：ADDED「首頁列印時球場示意圖的大小」

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **修改**：`components/tour/stages/KitchenViolationStage.tsx`（一個元素的 class）、`app/globals.css`（列印區塊）
- **測試**：`app/globals.guide-print.test.tsx` 加 1 個 it；`tests/e2e/i18n/tour.spec.ts` 加 1 個 test
- **不動**：翻譯檔、後端、核心套件、`package.json`
