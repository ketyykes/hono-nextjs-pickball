# Overview: follow-toc-active-section

## Scope

手機上目錄列跟著目前段落捲動。

**Size**: small — 一個元件
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 目錄列自動捲動與 `aria-current`

---

## Architecture

```
useScrollSpy -> TocBar -> scrollTo（只捲目錄列）
useReducedMotion -> TocBar
```
