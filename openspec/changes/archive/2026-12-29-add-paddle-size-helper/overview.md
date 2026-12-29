# Overview: add-paddle-size-helper

## Scope

握把尺寸與球拍重量的換算頁。

**Size**: small — 一個頁面、兩個小元件、兩組純函式與兩個入口
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 新增 `/paddle-size`
- 首頁規格段落與工具總覽的入口

---

## Architecture

```
lib/paddle-size/grip.ts -> GripSizeHelper (client) ┐
lib/paddle-size/weight.ts -> WeightConverter (client) ┴-> /paddle-size page (server) <- SpecsSection, /tools
```
