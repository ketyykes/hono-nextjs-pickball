# Overview: add-live-board-venue-display

## Scope

讓場邊的電視或平板直接當看板，現場的人掃 QR code 就能在手機上看。

**Size**: medium — 1 個元件與版面計算
**Frontend involved**: yes — 看板頁多一個按鈕與一個全畫面
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no — 沿用現有的輪詢資料

---

## What Changes

- 看板頁新增「大螢幕模式」（寬 768px 以上）
- 主揪的分享說明補一句公開範圍
- 直放的電視或平板也能用

---

## UI Mockups

```
+--------------------------------------------------+
| Round 3                                  [Exit]  |
| +----------+ +----------+ +----------+ | Resting |
| | Court 1  | | Court 2  | | Court 3  | | A  B    |
| | A        | | A        | | A        | |         |
| | B     11 | | B        | | B        | | Next up |
| | -------- | | -------- | | -------- | | A  C    |
| | C        | | C        | | C        | |         |
| | D      7 | | D        | | D        | | [ QR ]  |
| +----------+ +----------+ +----------+ | Scan    |
+--------------------------------------------------+
```

---

## Architecture

```
LiveBoardClient (poll 10s) -> LiveBoardView -> LiveBoardDisplay (Radix Dialog, full viewport)
                                                 |- displayLayout(courtCount)
                                                 |- holdScreenWakeLock()
                                                 |- LiveShareQr(url, label)
```
