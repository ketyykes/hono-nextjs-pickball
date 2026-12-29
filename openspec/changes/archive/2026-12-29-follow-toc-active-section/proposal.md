# Proposal: follow-toc-active-section

## Why

首頁目錄列有 13 段，手機寬度只看得到前三、四段。讀到後面時，目前段落的高亮在畫面外，讀者看不出自己在哪裡，也要先往右滑才找得到下一段。這一項在 2026-12-23 的稽核就列出，當時排在其他首頁 change 之後再做。

更根本的問題是判定本身。2026-12-29 以正式站實測：375×760 時 13 段中有 9 段讀到時目錄不會標示，停在前一個較短的段落；1280×800 時也有 2 段。`useScrollSpy` 要求段落的 20% 出現在一小條區域內，比視窗高很多的段落永遠達不到。

另外，目前段落只用顏色表示，讀屏使用者不知道。

## What Changes

- 目前段落改為「開頭已越過視窗高度 40% 處的最後一段」，不論段落多長都認得出來；回到首屏時不標示。
- 目前段落改變時，目錄列把它的連結捲到中間；頁面本身不捲動。
- 使用者要求減少動態時直接到位，不做平滑捲動。
- 目前段落的連結加上 `aria-current="location"`。

沒有 **BREAKING** 變更，不新增相依，不改後端與文案。

不做：改變目錄列的外觀或段落；加上左右箭頭。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `pickleball-guide-page`：ADDED「目錄列跟著目前的段落捲動」；MODIFIED「互動行為由三支 hooks 提供且各有 smoke test」「沿用 hooks 控制 sticky shadow / 主動 TOC link / scroll fade-in」（只改目前段落的說法）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **修改**：`components/guide/TocBar.tsx`、`hooks/useScrollSpy.ts`
- **測試**：更新 `components/guide/TocBar.test.tsx`、`hooks/useScrollSpy.test.ts`、`tests/e2e/specs/guide-skills.spec.ts`
- **不動**：文案、後端
