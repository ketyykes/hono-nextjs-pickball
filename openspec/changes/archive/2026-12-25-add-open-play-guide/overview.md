# Overview: add-open-play-guide

## Scope

給第一次去臨打的人看的一頁說明。

**Size**: small — 一個靜態頁與兩個入口
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 新增 `/open-play`
- 首頁段落與工具總覽的入口

---

## Architecture

```
data/open-play.ts -> /open-play page (server) <- PlayHabitsSection, /tools
```
