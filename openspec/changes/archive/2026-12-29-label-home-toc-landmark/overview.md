# Overview: label-home-toc-landmark

## Scope

替首頁目錄列加上無障礙名稱。

**Size**: small — 一個屬性
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 目錄列的 `aria-label`

---

## Architecture

```
home.tocLabel -> TocBar <nav aria-label>
```
