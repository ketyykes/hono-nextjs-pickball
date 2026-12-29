# Overview: add-warmup-timer

## Scope

跟著倒數做的 5 分鐘暖身頁。

**Size**: medium — 一個頁面、一個計時元件、一組純函式與兩個入口
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 新增 `/warmup`
- 練習菜單與工具總覽的入口

---

## Architecture

```
data/warmup.ts -> lib/warmup/clock.ts -> WarmupTimer (client) -> /warmup page (server) <- /drills, /tools
                                         WarmupTimer -> lib/scoreboard/screen-wake-lock.ts
```
