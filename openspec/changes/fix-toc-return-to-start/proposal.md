# Proposal: fix-toc-return-to-start

## Why

2026-12-29 完整 E2E 中「375 寬時讀到每一段…」失敗 1 次：回到首屏後，目錄列停在最右邊（位置 717）。原因是 `follow-toc-active-section` 的判斷漏洞：目前段落消失時，程式先看目錄列是否已在開頭（位置 0）才決定要不要捲回；若平滑捲動剛開始、位置還是 0，就會略過，先前的捲動繼續跑到最右邊。讀者快速來回滑動，或手機較慢時會遇到。

## What Changes

- 回到首屏時一律直接回到開頭，不做平滑捲動，進行中的捲動因此被取消。

沒有 **BREAKING** 變更，不新增相依、文案，不改後端。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `pickleball-guide-page`：MODIFIED「目錄列跟著目前的段落捲動」（新增一個情境）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **修改**：`components/guide/TocBar.tsx`
- **測試**：更新 `components/guide/TocBar.test.tsx`
- **不動**：其餘全部
