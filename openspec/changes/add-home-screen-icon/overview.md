# Overview: add-home-screen-icon

## Scope

補上手機主畫面的圖示與名稱。

**Size**: small — 一張圖、三個 metadata 欄位
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 主畫面圖示與短名稱

---

## Architecture

```
public/icon.svg -> scripts/build-home-screen-icon.mjs -> public/apple-touch-icon.png <- layout metadata
```
