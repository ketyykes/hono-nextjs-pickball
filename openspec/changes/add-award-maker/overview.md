# Overview: add-award-maker

## Scope

選獎項、填名字就能列印的獎狀。

**Size**: small — 一個頁面、一個元件、一段列印樣式與兩個入口
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 新增 `/award`
- 賽程表頁與工具總覽的入口

---

## Architecture

```
data/awards.ts -> AwardMaker (client) -> /award page (server) <- /tournament, /tools
components/form/SelectField.tsx <- AwardMaker, CourtSign
```
