# Proposal: fix-toc-return-to-start

## Why

2026-12-29 完整 E2E 中「讀到每一段…」在 Chromium 與 Safari 共失敗 3 次：回到首屏後，目錄列停在最右邊。`follow-toc-active-section` 讓目錄列以平滑捲動跟著目前段落，但平滑捲動被新的捲動打斷時不可靠。讀者快速來回滑動，或手機較慢時，目錄列會停在錯誤的位置。

## What Changes

- 目錄列換段與回到首屏時一律直接到位，不再使用平滑捲動。

沒有 **BREAKING** 變更，不新增相依、文案，不改後端。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `pickleball-guide-page`：REMOVED「目錄列跟著目前的段落捲動」；ADDED「目錄列標出目前段落並保持在畫面內」（取代前者，拿掉平滑捲動）；MODIFIED「沿用 hooks 控制 sticky shadow / 主動 TOC link / scroll fade-in」（只更新參照的名稱）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **修改**：`components/guide/TocBar.tsx`
- **測試**：更新 `components/guide/TocBar.test.tsx`
- **不動**：目前段落的判定（`hooks/useScrollSpy.ts`）、E2E
