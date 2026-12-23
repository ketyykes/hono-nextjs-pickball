# Overview: add-glossary-page

## Scope

新增一頁可搜尋的匹克球術語表。

**Size**: small — 一個靜態頁與一個搜尋欄
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 新路由 `/glossary`：四類 47 個詞與搜尋
- 首頁擊球術語段落的入口

---

## Architecture

```
data/glossary.ts (groups, anchors) -> /glossary page (server) -> GlossaryBrowser (client, search)
messages glossary (zh-TW, en)      -> page text; the Chinese page also reads the English names
```
