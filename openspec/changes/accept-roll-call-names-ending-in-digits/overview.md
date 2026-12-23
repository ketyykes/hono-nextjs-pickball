# Overview: accept-roll-call-names-ending-in-digits

## Scope

讓名字最後帶數字的球友也能用接龍點名。

**Size**: small — 一條判斷規則與三句文案
**Frontend involved**: yes — 只有解析規則與文字
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 「小明2」「Amy2」不再被略過，也不再誤列為未到
- 提醒文字同步更新

---

## Architecture

```
parseRollCall -> extractName -> looksLikeName (digits allowed only at the end, 1-2) -> previewRollCall
```
