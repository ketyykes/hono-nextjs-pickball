# Overview: add-rule-changes-page

## Scope

2026 與 2027 年規則的對照頁。

**Size**: small — 一個靜態頁面與兩個入口
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 新增 `/rule-changes`

---

## Architecture

```
data/rule-changes.ts -> /rule-changes page (server) <- /rulings, /tools
```
