# Overview: suggest-pause-before-delete

## Scope

刪除參賽者前建議改為暫停，避免未打完的比賽送不出比分。

**Size**: small — 一個元件與三句文案
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 刪除確認視窗的說明與按鈕、一則錯誤訊息

---

## Architecture

```
PlayerList 刪除確認 -> 設為暫停（onToggleActive）或 確定刪除（onRemove）
submitScore 缺人 -> score.scoringFailed -> 說明原因與解法
```
