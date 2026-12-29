# Overview: add-team-name-ideas

## Scope

匹克球隊名的靈感清單與隨機抽選。

**Size**: small — 一個頁面、一個小元件與兩個入口
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 新增 `/team-names`
- 隊伍抽籤頁與工具總覽的入口

---

## Architecture

```
messages teamNames + data/team-names.ts -> /team-names page (server) -> TeamNamePicker (client)
/tournament/draw <-> /team-names <- /tools
```
