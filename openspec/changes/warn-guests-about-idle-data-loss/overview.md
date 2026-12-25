# Overview: warn-guests-about-idle-data-loss

## Scope

提醒訪客：Safari 可能清掉放了一週沒用的名單。

**Size**: small — 一個判定函式與一則提示
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 參賽者頁的提示

---

## Architecture

```
lib/idle-storage-deletion.ts -> IdleStorageNotice -> /matchmaker/players (guest, roster not empty)
```
