# Overview: add-tools-overview-page

## Scope

一頁列出站上所有工具與教學，並從首頁連過去。

**Size**: small — 一個靜態頁與兩個連結
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 新增 `/tools`
- 首頁兩處入口

---

## Architecture

```
data/tools.ts -> /tools page (server) <- home entry, Conclusion
```
