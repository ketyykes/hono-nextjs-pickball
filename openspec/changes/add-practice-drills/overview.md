# Overview: add-practice-drills

## Scope

今天有幾個人，就照哪一份菜單練 30 分鐘。

**Size**: small — 一個靜態頁
**Frontend involved**: yes — 新增頁面與一個入口
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 新增 `/drills`：9 個練習、三份 30 分鐘菜單
- 首頁「好習慣」段落加入口

---

## UI Mockups

```
+--------------------------------------+
| Practice Plans                       |
| [One] [Two] [Four]                   |
|                                      |
| Two Players        30 minutes total  |
| 1. Straight-Ahead Dinks       5 min  |
|    Setup / What to do / Goal         |
|    Too easy? Switch to crosscourt.   |
+--------------------------------------+
```

---

## Architecture

```
data/drills.ts (order, minutes) + messages/drills -> /drills (server)
```
