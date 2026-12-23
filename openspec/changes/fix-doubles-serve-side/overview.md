# Overview: fix-doubles-serve-side

## Scope

雙打換發後，計分板與錄影字幕會顯示正確的左右場。首頁球場圖的左右發球區改正，指南中「可以截擊的時機」由第三拍改為第四拍。

**Size**: medium — 影響 3 個 capability，但程式只改 6 個檔案
**Frontend involved**: yes — 發球指示文字與球場圖標籤
**DB schema touched**: no — 不新增欄位
**Data migration**: no — 由既有得分歷史計算
**Cross-component flow**: no — 同步的純函式

---

## What Changes

- 雙打發球得分制：看「本次取得發球權後得了幾分」，不看總分
- 計分板與字幕共用同一個判定
- 球場圖四個標籤左右對調
- 指南一句話勘誤
- 單打與落地得分制的結果不變

同一段比賽的發球位置對照。Us 先發，欄位為比分、發球員、位置。

```
rally won by      score  server      before  after
----------------  -----  ----------  ------  -----
(start)           0-0    Us   #2     right   right
Us                1-0    Us   #2     left    left
Us                2-0    Us   #2     right   right
Us                3-0    Us   #2     left    left
Them (side out)   3-0    Them #1     right   right
Us                3-0    Them #2     right   left   <- fixed
Us   (side out)   3-0    Us   #1     left    right  <- fixed
Us                4-0    Us   #1     right   left   <- fixed
Us                5-0    Us   #1     left    right  <- fixed
Them              5-0    Us   #2     left    left
```

---

## UI Mockups

計分板的版面不變，只有發球指示的左右不同。情境為 Us 以 3 分拿回發球權。

```
=== State 1: serve indicator (before) ===
┌──────────────────────────┐
│       Us · Play to 11    │
│             3            │
│   ● Server #1 · Left     │  ← wrong
│       [Won rally +]      │
└──────────────────────────┘

=== State 2: serve indicator (after) ===
┌──────────────────────────┐
│       Us · Play to 11    │
│             3            │
│   ● Server #1 · Right    │
│       [Won rally +]      │
└──────────────────────────┘
              │
              │ Us win the next rally
              ▼
=== State 3: same server, one point later ===
┌──────────────────────────┐
│       Us · Play to 11    │
│             4            │
│   ● Server #1 · Left     │
│       [Won rally +]      │
└──────────────────────────┘
```

球場圖的左右以各半場球員面向球網的方向為準。

```
=== State 4: court (before) ===            === State 5: court (after) ===
┌─────────┬─────────┐                      ┌─────────┬─────────┐
│  Left   │  Right  │                      │  Right  │  Left   │
├─────────┴─────────┤                      ├─────────┴─────────┤
│      Kitchen      │                      │      Kitchen      │
├ ─ ─ ─ net ─ ─ ─ ─ ┤                      ├ ─ ─ ─ net ─ ─ ─ ─ ┤
│      Kitchen      │                      │      Kitchen      │
├─────────┬─────────┤                      ├─────────┬─────────┤
│  Right  │  Left   │                      │  Left   │  Right  │
└─────────┴─────────┘                      └─────────┴─────────┘
```

---

## Architecture

發球位置只由核心的一個函式決定，計分板與字幕都向它要結果。

```
┌───────────────────────────────────────────┐
│ @pickball/core  scoreboard/rules.ts       │
│                                           │
│  resolveServeSide(state)                  │
│    ├─ singles / rally ──► getServeSide    │
│    ├─ side-out doubles ─► replay history  │
│    └─ history mismatch ─► getServeSide    │
└─────────┬───────────────────────┬─────────┘
          ▼                       ▼
┌───────────────────┐   ┌───────────────────┐
│ TeamPanel         │   │ captions.ts       │
│  └ ServeIndicator │   │  └ SRT file       │
└───────────────────┘   └───────────────────┘
```
