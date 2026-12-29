# Overview: add-tournament-duration

## Scope

比賽賽程表頁的時間估算。

**Size**: small — 一支純函式與一個元件
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 新增「要打多久？」

---

## Architecture

```
lib/tournament/schedule.ts -> duration.ts -> DurationEstimator (client) -> /tournament
```
