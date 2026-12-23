# Overview: enlarge-tour-diagram-text

## Scope

放大互動體驗四張圖的文字，讓手機上看得清楚。

**Size**: small — 四個元件的字級與位置
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 圖中文字放大，位置微調

---

## Architecture

```
viewBox 寬度 + 最窄圖寬 288px -> 每張圖的最小字級
```
