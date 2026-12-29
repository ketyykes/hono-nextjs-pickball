# Overview: follow-toc-active-section

## Scope

修正目前段落的判定，並讓手機上的目錄列跟著捲動。

**Size**: small — 一個元件與一支 hook
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 目前段落的判定、目錄列自動捲動與 `aria-current`

---

## Architecture

```
useScrollSpy -> TocBar -> scrollTo（只捲目錄列）
useReducedMotion -> TocBar
```
