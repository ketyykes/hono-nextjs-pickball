# Overview: fix-mobile-blocked-controls

## Scope

手機上有幾個操作按不到：橫放時新增參賽者的送出鈕在畫面外、直向小螢幕的導覽列蓋住對話框標題、計分板專注模式的退出鈕蓋住「關閉提示」。這次一併修好，並讓鍵盤焦點在對話框關閉後留在原處。

**Size**: large — 依規則算影響五個 capability；其中兩個只改規格裡的一個數字，實際程式改動很小（1 個新檔、約 10 個檔各改幾行）。
**Frontend involved**: yes — 對話框、下拉選單、計分板提示橫幅。
**DB schema touched**: no — 純前端。
**Data migration**: no — 不搬移資料。
**Cross-component flow**: no — 沒有非同步流程；焦點還原是單一同步回呼。

---

## What Changes

- 對話框不超過視窗，內容太高時在框內捲動
- 對話框與下拉選單疊在導覽列之上
- 關閉鈕的點擊範圍加大為 44x44px
- 關閉對話框後焦點回到開啟它的按鈕，按鈕不在了就到名單標題
- 專注模式的轉向提示讓出退出鈕的位置

```
=== Before (z-index) ===
120  serve-change toast
110  site navbar          <- covers dialog title
 50  dialog, overlay, select
 40  focus-mode buttons
 30  recording panel, local banner

=== After ===
130  dialog, overlay, select
120  serve-change toast
110  site navbar
 40  focus-mode buttons
 30  recording panel, local banner
```

---

## UI Mockups

手機橫放（667x375）時的新增參賽者對話框。

```
=== State 1: before ===
      ┌ - - title, close (off screen) - - ┐
┌─────┼───────────────────────────────────┼──────┐ y=0
│     │ Name    [______________]          │      │
│     │ Gender  [Male v]                  │      │
│     │ Rating  [______]                  │      │
└─────┼───────────────────────────────────┼──────┘ y=375
      └ - - Cancel, Add (off screen) - - -┘  <- cannot scroll

=== State 2: after, just opened ===
┌────────────────────────────────────────────────┐ y=0
│     ┌───────────────────────────────────┐ 1rem │
│     │ Add player                    [x] │      │
│     │ Name    [______________]         ┃│      │
│     │ Gender  [Male v]                 ┃│      │
│     └───────────────────────────────────┘ 1rem │
└────────────────────────────────────────────────┘ y=375
                    │ scroll inside the dialog
                    ▼
=== State 3: after, scrolled to the end ===
┌────────────────────────────────────────────────┐
│     ┌───────────────────────────────────┐      │
│     │ Rating  [3.00]                    │      │
│     │ [Beginner 1.00] [..] [..]        ┃│      │
│     │               [Cancel] [Add]     ┃│      │
│     └───────────────────────────────────┘      │
└────────────────────────────────────────────────┘
```

直向專注模式的轉向提示；退出鈕固定在右上角。

```
=== State 1: before ===
┌──────────────────────────────┐
│ Rotate for best view    [x[#]│  <- [#] exit covers [x]
├──────────────────────────────┤

=== State 2: after ===
┌──────────────────────────────┐
│ Rotate for best view [x] [#] │  <- both can be tapped
├──────────────────────────────┤
```

關閉對話框後的焦點去向。

```
opened by            closed with           focus goes to
[Add player]    ->   any way          ->   [Add player]
[Add first]     ->   cancel           ->   [Add first]
[Add first]     ->   added            ->   list title (h1)
[Edit] in a row ->   any way          ->   same [Edit]
[Delete]        ->   cancel           ->   same [Delete]
[Delete]        ->   confirm          ->   list title (h1)
[Reset match]   ->   any way          ->   [Reset match]
```

---

## Architecture

共用元件決定高度與層級；焦點由開啟對話框的頁面記住按鈕，再交給一個純函式還原。

```
components/ui/dialog, alert-dialog, select
   max height + scroll + z-130 + 44px close area
        ▲               ▲                ▲
        │               │                │
  players/page     PlayerList        ActionBar
  add, edit        delete            reset
        │               │                │
        └──────┬────────┘                └─▶ Radix Trigger
               ▼                             restores focus
     lib/dialogFocus.ts
     returnFocusOnClose(event, opener, fallback)
```

---

## Task Tree

```
1 Baseline
└── 2 Dialog size, layer, close area
    └── 3 Focus return on the players page
        └── 4 Focus return on match reset
            └── 5 Orientation hint in focus mode
                └── 6 Comments, docs, E2E
                    └── 7 Acceptance, merge, archive
```

---

## Cross-Cutting Impact

| 區域 | 受影響的畫面 | 改變 |
|---|---|---|
| `components/ui/dialog.tsx` | 新增、編輯、貼上接龍、分享看板、比賽結束 | 高度、層級、關閉鈕 |
| `components/ui/alert-dialog.tsx` | 刪除、重置名單、重置比賽、開新球聚、清除資料、停止分享、錄影的兩個確認框 | 高度、層級 |
| `components/ui/select.tsx` | 性別、換人、計分板設定列 | 層級 |
| `players/page.tsx`、`PlayerList`、`PlayerCard`、`EmptyRoster` | 參賽者頁 | 焦點 |
| `ActionBar`、`OrientationHint`、`Scoreboard` | 計分板 | 焦點、提示橫幅 |
| 主 spec 三處層級敘述 | scoreboard、scoreboard-recording、user-data-sync | 只改敘述 |
