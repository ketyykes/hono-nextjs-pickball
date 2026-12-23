# Overview: add-player-recap-card

## Scope

在統計頁為一位球員產生可分享的戰績圖片。

**Size**: medium — 新的統計與版面，並抽出今日戰報的共用部分
**Frontend involved**: yes
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: yes

---

## What Changes

- 統計頁新增按鈕與視窗
- 今日戰報的版面與預覽改為共用

---

## Architecture

```
LocalStatsContent / RemoteStatsContent -> PlayerRecapDialog (choose a player)
PlayerRecapDialog, SessionRecapDialog  -> RecapImagePreview (draw, hide names, share)
player-recap -> player-recap-scene \
session-recap -> recap-scene        -> layoutRecap -> recap-canvas (PNG)
```
