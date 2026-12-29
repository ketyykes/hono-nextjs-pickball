# Overview: fix-toc-return-to-start

## Scope

目錄列換段時直接到位，修正快速滑動時停在錯誤位置。

**Size**: small — 一個元件
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 目錄列不再使用平滑捲動

---

## Architecture

```
useScrollSpy -> TocBar -> scrollTo（instant，只捲目錄列）
```
