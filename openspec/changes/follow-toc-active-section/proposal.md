# Proposal: follow-toc-active-section

## Why

首頁目錄列有 13 段，手機寬度只看得到前三、四段。讀到後面時，目前段落的高亮在畫面外，讀者看不出自己在哪裡，也要先往右滑才找得到下一段。這一項在 2026-12-23 的稽核就列出，當時排在其他首頁 change 之後再做。

另外，目前段落只用顏色表示，讀屏使用者不知道。

## What Changes

- 目前段落改變時，目錄列把它的連結捲到中間；頁面本身不捲動。
- 使用者要求減少動態時直接到位，不做平滑捲動。
- 目前段落的連結加上 `aria-current="location"`。

沒有 **BREAKING** 變更，不新增相依，不改後端與文案。

不做：改變目錄列的外觀、段落或高亮的判定方式；加上左右箭頭。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `pickleball-guide-page`：ADDED「目錄列跟著目前的段落捲動」

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **修改**：`components/guide/TocBar.tsx`
- **測試**：更新 `components/guide/TocBar.test.tsx`、`tests/e2e/specs/guide-skills.spec.ts`
- **不動**：`hooks/useScrollSpy.ts`、文案、後端
