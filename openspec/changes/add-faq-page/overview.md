# Overview: add-faq-page

## Scope

給還沒打過的人看的 14 題短答。

**Size**: small — 一個靜態頁與兩個入口
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 新增 `/faq`
- 首頁與工具總覽的入口

---

## Architecture

```
data/faq.ts -> /faq page (server) <- 首頁指南開頭, /tools
```
