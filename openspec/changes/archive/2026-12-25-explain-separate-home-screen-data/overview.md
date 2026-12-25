# Overview: explain-separate-home-screen-data

## Scope

由主畫面開啟而名單為空時，說明原名單在哪裡。

**Size**: small — 一個小元件與一個判定函式
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 參賽者頁的一則說明

---

## Architecture

```
players/page -> HomeScreenRosterNotice -> lib/idle-storage-deletion (hasSeparateHomeScreenStorage)
```
