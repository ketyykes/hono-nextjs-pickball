# Overview: add-rule-disputes-page

## Scope

球場上吵起來時，一條一句答案加規則條號，可以直接給對方看或貼到群組。

**Size**: medium — 一個靜態頁、一個分享按鈕
**Frontend involved**: yes — 新增頁面與兩個入口
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 新增 `/rulings`：11 條常見爭議
- 首頁犯規段落、速查表各加一個入口

---

## UI Mockups

```
+----------------------------------------+
| How to call it                         |
| [In or out] [Touching] [Play on?]      |
|                                        |
| Can't tell if it hit the line?         |
| It's in.                               |
| Call it out only if you clearly see... |
| Rule 8.E, 8.F                  [Share] |
+----------------------------------------+
```

---

## Architecture

```
data/rulings.ts (order, rule numbers) + messages/rulings
        -> /rulings (server) -> ShareRulingButton (client) -> shareText
```
