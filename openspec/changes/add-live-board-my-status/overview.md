# Overview: add-live-board-my-status

## Scope

球友在即時看板選出自己後，直接看到這輪在哪個場地、和誰打。

**Size**: small — 1 個 capability，3 個新產品檔；一個只存在裝置上的設定
**Frontend involved**: yes — 看板頁上方多一塊
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no — 只用看板已有的資料，在瀏覽器端計算

---

## What Changes

- 看板上方多「你是哪一位？」選單與一句結論
- 自己的名字在各區塊加外框與「（你）」
- 名字只記在這台裝置，不送往伺服器

```
=== Before ===
open board -> scan every court for my name -> maybe scan the resting list

=== After ===
open board -> "Round 3: You're on Court 2 with Amy, against Ben and Carl."
```

---

## UI Mockups

```
=== Phone, after choosing a name ===
┌──────────────────────────────────┐
│ Live Board                       │
│ Updated at 19:42:10              │
│ ┌──────────────────────────────┐ │
│ │ Which player are you?        │ │
│ │ [ Dana                    v] │ │
│ │ We'll point out your court...│ │
│ │ Round 3: You're on Court 2   │ │
│ │ with Amy, against Ben and    │ │
│ │ Carl.                        │ │
│ │ Next-round estimate: May play│ │
│ └──────────────────────────────┘ │
│ Round 3                          │
│ Court 2   [Dana (you)] [Amy]     │
│           [Ben] [Carl]           │
└──────────────────────────────────┘
```

---

## Architecture

```
POST /api/live-board (unchanged)
        |
LiveBoardClient (poll 10s) --> LiveBoardView
                                 |-- MyStatusPanel <-- findMyStatus(board, round, name)
                                 |-- PlayerChips   <-- MyIndexContext
localStorage live-board:my-name:v1 <--> loadMyName / saveMyName
```
