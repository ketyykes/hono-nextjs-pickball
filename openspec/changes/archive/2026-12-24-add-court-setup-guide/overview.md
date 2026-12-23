# Overview: add-court-setup-guide

## Scope

新增一頁，教人把羽球場或空地變成標準匹克球場。

**Size**: small — 一個靜態頁與一張示意圖
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 新路由 `/court-setup`：三個段落、13 個步驟、一張半場示意圖
- 首頁場地段落的入口

---

## Architecture

```
data/court-setup.ts (sections, meters) -> /court-setup page + BadmintonCourtDiagram
messages courtSetup                    -> page text
```
