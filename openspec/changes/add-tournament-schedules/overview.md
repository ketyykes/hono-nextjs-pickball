# Overview: add-tournament-schedules

## Scope

給固定搭檔的小比賽一頁現成的循環賽與單淘汰賽程表，可以直接印。

**Size**: medium — 1 個新頁、1 個純函式模組，沒有新的 client 元件
**Frontend involved**: yes — 新頁 `/tournament`
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no — 伺服器渲染的靜態頁

---

## What Changes

- 新頁 `/tournament`：循環賽 3 至 8 隊、單淘汰 4 至 16 隊
- 只印展開的表，附隊名、比分、名次欄
- 輪轉表頁尾連到這一頁

```
=== Before ===
fixed teams -> draw a bracket by hand

=== After ===
/tournament -> open "6 teams" -> play, or print and fill in
```

---

## UI Mockups

```
=== Knockout, 5 teams, desktop / print ===
 Quarterfinals        Semifinals             Final
 +-----------+        +--------------+
 | Match 1   |        | Match 2      |
 | Team 4    |        | Team 1       |       +--------------+
 | Team 5    |        | Winner of 1  |       | Match 4      |
 +-----------+        +--------------+       | Winner of 2  |
                      +--------------+       | Winner of 3  |
                      | Match 3      |       +--------------+
                      | Team 2       |
                      | Team 3       |
                      +--------------+

=== Knockout, phone ===
 Quarterfinals
 [Match 1  Team 4 / Team 5]
 Semifinals
 [Match 2  Team 1 / Winner of 1]
 ...
```

---

## Architecture

```
lib/tournament/schedule.ts
  roundRobin(teams) -> rounds of [a, b]
  knockout(teams)   -> rounds of { number, position, slots }
        |
app/[locale]/tournament/page.tsx (server) --> <details> per team count
        |
globals.css @media print (shares the rotation marks)
```
