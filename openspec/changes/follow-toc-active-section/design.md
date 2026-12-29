# Design: follow-toc-active-section

## Context

- `useScrollSpy` 已提供目前段落的 id，目錄列是可橫向捲動的 `div`。

## Goals

- 讀到哪裡，目錄就看得到哪裡。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：自己計算位置，不用 `scrollIntoView`

`scrollIntoView` 會連外層一起捲動，讀者正在滑頁面時會被打斷。改以連結與目錄列中心的距離計算，只呼叫目錄列的 `scrollTo`；超出範圍時瀏覽器會自動夾在頭尾，寬螢幕放得下全部連結時沒有作用。

### D2：減少動態時用 `instant`

不用 `auto`：`auto` 會沿用 CSS 的 `scroll-behavior`，結果取決於別處的樣式。

### D3：`aria-current="location"`

與高亮同一個條件，值為 `location`，表示同一頁中的目前位置。

## 文案

沒有新增或修改。

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|

（無）

## Risks

- [Risk] 使用者正在橫向滑目錄時，頁面仍有慣性捲動而換段，目錄會被帶走 → 影響輕微，只在換段的瞬間發生，接受。
