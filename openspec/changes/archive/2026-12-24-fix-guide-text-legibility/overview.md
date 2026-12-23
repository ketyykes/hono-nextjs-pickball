# Overview: fix-guide-text-legibility

## Scope

讓首頁與互動體驗中看不清楚的文字變得可讀。

**Size**: small — 顏色、字級與一個標籤位置
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 首頁提示卡粗體、首頁球場圖、互動體驗的次要文字

---

## Architecture

```
Section [&_strong]:text-foreground  --overridden by-->  HighlightBox [&_strong]:text-inherit!
kitchenScene.ts (band colors)       -->  KitchenViolationStage + contrast test
```
