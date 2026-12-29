# Overview: add-open-play-bingo

## Scope

等上場時玩的賓果卡。

**Size**: medium — 一個頁面、一個元件、兩個小模組與兩個入口
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 新增 `/bingo`
- 第一次去臨打頁與工具總覽的入口

---

## Architecture

```
data/bingo.ts -> lib/bingo/card.ts -> BingoCard (client) -> /bingo page (server) <- /open-play, /tools
                 lib/bingo/storage.ts -> BingoCard
```
