# Overview: fix-toc-return-to-start

## Scope

修正目錄列捲動途中回到首屏時停在錯誤位置。

**Size**: small — 一個條件
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 目錄列回到開頭的時機

---

## Architecture

```
useScrollSpy 為 null -> TocBar -> scrollTo(0)
```
