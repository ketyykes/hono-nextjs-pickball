# Overview: add-session-recap-image

## Scope

歷史頁有今日紀錄時，可以把當天的對戰整理成一張圖片，預覽後分享或下載。姓名可隱藏，不含強度分數，全程在瀏覽器完成。

**Size**: medium — 影響兩個 capability（一個全新），新增六個模組；沒有新依賴。
**Frontend involved**: yes — 歷史頁多一個按鈕與一個視窗。
**DB schema touched**: no — 不寫入任何儲存。
**Data migration**: no — 只讀取畫面上已有的紀錄。
**Cross-component flow**: yes — 產圖是非同步的，切換隱藏姓名會重畫。

---

## What Changes

- 歷史頁選「今日」且有紀錄時出現「製作今日戰報」
- 視窗內預覽圖片，可隱藏姓名
- 支援時用系統分享，否則下載 PNG

```
=== Before ===
history (today) : range filter, match cards
export          : one round only, from the matches page

=== After ===
history (today) : range filter, [Create today's recap], match cards
recap image     : totals, closest match, streak, most played, partners
```

---

## UI Mockups

歷史頁入口、視窗的三個狀態，以及圖片版面。

```
=== State 1: history page, today has records ===

┌──────────────────────────────────────────┐
│ (Today) This week  This month  ...       │
│                                          │
│ [ Create today's recap ]                 │
│                                          │
│ ┌ match card ────────────────────────┐   │
│ └────────────────────────────────────┘   │
└──────────────────────────────────────────┘
              │ click
              ▼
=== State 2: drawing ===

┌──────────────────────────────────────────┐
│ Session Recap                        [x] │
│ The image is created on this device ...  │
│ [ ] Hide player names                    │
│ The image includes player names. ...     │
│ Creating the image...                    │
│            [ Share or download ] disabled│
└──────────────────────────────────────────┘
              │ done            │ error
              ▼                 ▼
=== State 3: ready ===      === State 4: failed ===

┌───────────────────────┐   ┌──────────────────────┐
│ [ ] Hide player names │   │ Couldn't create the  │
│ ┌───────────────────┐ │   │ image. Close this    │
│ │   preview image   │ │   │ window and try again.│
│ └───────────────────┘ │   │ button stays disabled│
│ [ Share or download ] │   └──────────────────────┘
└───────────────────────┘
  toggling the checkbox goes back to State 2

=== Image layout, 1080 wide, up to 1520 high ===

┌──────────────────────────────────────────┐
│             Pickleball Guide             │
│              Session Recap               │
│       Wednesday, December 23, 2026       │
│ ┌────────────┐┌────────────┐┌───────────┐│
│ │ 5          ││ 5          ││ 94        ││
│ │ Matches    ││ Players    ││ Points    ││
│ └────────────┘└────────────┘└───────────┘│
│ ┌ Closest match ───────────────────────┐ │
│ │ Amy                             Cara │ │
│ │ Ben            13 : 11           Eve │ │
│ └──────────────────────────────────────┘ │
│ ┌ Longest win streak ──────────────────┐ │
│ │ Amy                           4 wins │ │
│ └──────────────────────────────────────┘ │
│ ┌ Most matches played ─────────────────┐ │
│ │ 3 players tied             5 matches │ │
│ └──────────────────────────────────────┘ │
│ ┌ Top partners ────────────────────────┐ │
│ │ Amy, Ben                   3 matches │ │
│ └──────────────────────────────────────┘ │
│               site address               │
└──────────────────────────────────────────┘
```

---

## Architecture

判斷集中在純函式，繪製與瀏覽器分享各自獨立。

```
HistoryView          RemoteHistoryView
(local records)      (cloud records)
      │                     │
      └────────┬────────────┘
               ▼
      SessionRecapDialog ──────────▶ saveVideo (existing)
         │         │                 share or download
         │         └─ recap-text (messages, date)
         ▼
      session-recap      totals and leaders, no ratings
         │
         ▼
      recap-canvas  ───▶ recap-scene   content and layout
      fonts, PNG
```

---

## Sequence Diagram

圖片在按下分享前就準備好，點擊時直接呼叫系統分享。

```
User          Dialog            recap-canvas       Browser
 │  open        │                    │                │
 │─────────────▶│  render(names)     │                │
 │              │───────────────────▶│ load fonts     │
 │              │◀───── PNG ─────────│ draw           │
 │◀─ preview ───│                    │                │
 │  hide names  │                    │                │
 │─────────────▶│  drop old image    │                │
 │              │  render(hidden)    │                │
 │              │───────────────────▶│                │
 │◀─ preview ───│◀───── PNG ─────────│                │
 │  share       │                    │                │
 │─────────────▶│  share(file), same click            │
 │              │────────────────────────────────────▶│
 │              │  unsupported or failed: download    │
 │              │────────────────────────────────────▶│
```
