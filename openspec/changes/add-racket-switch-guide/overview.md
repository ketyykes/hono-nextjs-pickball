# Overview: add-racket-switch-guide

## Scope

給打過羽球、網球、桌球的人看的一頁說明。

**Size**: small — 一個靜態頁與兩個入口
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 新增 `/from-other-sports`
- 首頁段落與工具總覽的入口

---

## Architecture

```
data/racket-switch.ts -> /from-other-sports page (server) <- CourtSection, /tools
```
