# Overview: cover-delete-midmatch-e2e

## Scope

刪除場上球員的端對端測試。

**Size**: small — 一條 E2E
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 只有測試

---

## Architecture

```
參賽者頁刪除 -> 計分板打完兩個場地 -> 對戰頁回填 -> 手動送出缺人的場次
```
