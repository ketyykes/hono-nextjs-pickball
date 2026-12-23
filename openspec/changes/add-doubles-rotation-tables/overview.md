# Overview: add-doubles-rotation-tables

## Scope

新增一頁雙打輪轉表 `/rotation`：5 至 16 人，不必輸入名字，照表換搭檔，也能印出來。

**Size**: medium — 1 個新 capability，3 個新產品檔；固定資料，沒有狀態
**Frontend involved**: yes — 新頁面、對戰頁的一個連結、列印
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no — 伺服器渲染的靜態頁，只有列印按鈕是 client 元件

---

## What Changes

- 新公開頁，中英各一；網站地圖 38 變 40 個網址
- 15 張表：搭檔不重複、隨時停下來都公平
- 展開哪張就印哪張，附手寫名字的格線

```
=== Before ===
want a rotation -> /matchmaker -> enter every name first

=== After ===
want a rotation -> /rotation -> open "8 players, 2 courts" -> play or print
```

---

## UI Mockups

```
=== Phone ===                        === Printed (open table only) ===
┌────────────────────────────┐       ┌───────────────────────────────┐
│ Doubles Round-Robin Tables │       │ Doubles Round-Robin Tables    │
│ [5] [6] [7] [8] ... [16]   │       │ 8 players                     │
│ [ Print ]                  │       │ 2 courts: 7 rounds, 7 games   │
│ 8 players                  │       │ 1 ______  2 ______  3 ______  │
│ > 1 court: 8 rounds, ...   │       │ Round 1      Round 2          │
│ v 2 courts: 7 rounds, ...  │       │ Court 1: ... Court 1: ...     │
│   Round 1                  │       │ Court 2: ... Court 2: ...     │
│   Court 1: 1 & 2 vs. 3 & 4 │       └───────────────────────────────┘
│   Court 2: 5 & 6 vs. 7 & 8 │
└────────────────────────────┘
```

---

## Architecture

```
data/rotation/tables.ts (fixed data, checked by tests)
      |
      +--> lib/rotation/summary.ts --> app/[locale]/rotation/page.tsx (server)
messages/*.json (rotation) ---------------^        |--> PrintButton (client)
components/matchmaker/EmptyStage.tsx --link--> /rotation --link--> /matchmaker
```
