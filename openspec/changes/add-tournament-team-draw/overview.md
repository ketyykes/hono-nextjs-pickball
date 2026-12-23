# Overview: add-tournament-team-draw

## Scope

貼上隊名，當場抽出號碼，對戰直接貼進群組。

**Size**: medium — 一個頁面、一個表單元件、兩個純函式模組
**Frontend involved**: yes — 新增頁面與一個入口
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 新增 `/tournament/draw`
- 賽程表頁加入口

---

## UI Mockups

```
+-----------------------------------+
| Team Draw                         |
| Teams (one per line)              |
| [ Amy & Bob                     ] |
| (o) Round Robin ( ) Single Elim.  |
| [Draw]                            |
|                                   |
| Draw Results (draw 1, 4 teams)    |
| 1. Cara & Dan   2. Amy & Bob ...  |
| Round 1  Cara & Dan vs. ...       |
| [Share results]                   |
+-----------------------------------+
```

---

## Architecture

```
textarea -> parseTeams -> drawOrder (crypto) -> drawRounds (schedule.ts)
         -> screen + shareText;  localStorage keeps text and last draw
```
