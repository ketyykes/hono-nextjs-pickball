# Overview: add-roll-call-to-empty-stage

## Scope

沒有名單時，對戰頁的空白狀態可以直接貼上 LINE 接龍，確認後在同一頁按「建立第一輪」，不必換到參賽者頁再回來。登入者若這台裝置有可匯入的舊資料，會先看到提示。

**Size**: medium — 影響三個 capability（match-stage、player-roster、data-transfer），程式碼改動小，沒有新增產品檔案。
**Frontend involved**: yes — 空白狀態多一個主要按鈕，說明文字改寫。
**DB schema touched**: no — 沿用既有端點。
**Data migration**: no — 不搬移資料。
**Cross-component flow**: yes — 雲端模式的名單與回合各走一個佇列，回合可能先送達。

---

## What Changes

- 空白狀態的主要動作改為「貼上接龍點名」，「加入參賽者」變成次要
- 確認後同一位置切換為「建立第一輪」，焦點移過去
- 兩頁共用同一個套用函式
- 登入者雲端為空、本機有資料時，顯示既有的匯入提示

```
=== Before ===
Matches page -> Players page -> paste -> confirm -> Matches page -> create

=== After ===
Matches page -> paste -> confirm -> create
```

---

## UI Mockups

空白狀態由目前畫面到建立第一輪的變化；它在頁面上的位置不變（本輪設定之後）。

```
=== State 1: before this change, no active players ===

┌ - - - - - - - - - - - - - - - - - - - - - ┐
           No players available
    Add players ... on the Players page ...
               [ Add players ]
└ - - - - - - - - - - - - - - - - - - - - - ┘

=== State 2: after, empty roster or everyone sitting out ===

┌───────────────────────────────────────────┐
│ The cloud has no players yet, but this    │ <- only when signed in,
│ device has data ... [Go to the Data page] │    cloud empty and
└───────────────────────────────────────────┘    local data exists
┌ - - - - - - - - - - - - - - - - - - - - - ┐
           No players available
    Paste the sign-up list ... or do it one
    by one on the Players page.
   [ Roll call from sign-up list ]  primary
   [ Add players ]                  outline
└ - - - - - - - - - - - - - - - - - - - - - ┘
              │ roll call
              ▼
=== State 3: existing dialog, unchanged ===

┌───────────────────────────────────────────┐
│ Roll call from a sign-up list         [x] │
│ [ paste area ] -> Preview -> names        │
│          [Cancel] [Edit text] [Confirm]   │
└───────────────────────────────────────────┘
      │ confirm                 │ cancel
      ▼                         ▼
=== State 4 ===             back to State 2,
                            roster unchanged
┌ - - - - - - - - - - - - - - - - - - - - - ┐
               No rounds yet
           [ Create first round ]  <- focused
└ - - - - - - - - - - - - - - - - - - - - - ┘
```

---

## Architecture

兩個頁面共用對話框與套用函式，寫入仍走既有的名單 store。

```
matchmaker/page ──▶ EmptyStage ──▶ RollCallDialog ◀── players/page
      │                                  │                  │
      │        RollCallChanges ◀─────────┘                  │
      └──────────────┬──────────────────────────────────────┘
                     ▼
           applyRollCallChanges
           1. updatePlayer x N   2. addPlayer x M
                     │
                     ▼
              useRosterStore ──▶ LocalStorage or cloud PUT
```

---

## Sequence Diagram

雲端模式點名後立刻建立第一輪；名單與回合的先後順序不影響最後結果。

```
User        Matches page       roster queues      round queue     API
 │ confirm       │                   │                 │           │
 │──────────────▶│ add A, B, C       │                 │           │
 │               │──────────────────▶│ PUT A, B, C     │           │
 │               │                   │────────────────────────────▶│
 │◀─ focus ──────│                   │                 │           │
 │ create        │                   │                 │           │
 │──────────────▶│ round uses the same ids             │           │
 │               │────────────────────────────────────▶│ PUT round │
 │               │                   │                 │──────────▶│
 │               │                   │                 │◀── ok ────│
 │               │                   │◀─────────────── ok ─────────│
 │ reload: roster and round are the same as before     │           │
```
