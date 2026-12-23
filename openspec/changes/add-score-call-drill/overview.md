# Overview: add-score-call-drill

## Scope

新增「報分練習」頁 `/quiz/score-call`：看目前的報分和這一球的輸贏，選出下一球怎麼報。題目由計分引擎即時產生，錯三題結束，成績可以分享。

**Size**: medium — 4 個 capability（1 個全新），7 個新產品檔；沒有新相依，也不跨服務
**Frontend involved**: yes — 新頁面，加上測驗頁與指南的入口
**DB schema touched**: no — 最佳紀錄只存在瀏覽器
**Data migration**: no
**Cross-component flow**: yes — 練習題、計分題、成績、再玩一輪有先後順序

---

## What Changes

- 新公開頁，中英各一；網站地圖 34 變 36 個網址
- 出題、進度、紀錄各一個純函式模組，規則全部來自核心
- 測驗頁第三個連結、指南計分段落一個連結
- 中英文案各 42 個 key

```
=== Before ===
/quiz              : rules quiz + 2 links
/#scoring          : text only

=== After ===
/quiz              : same + link to score-calling practice
/#scoring          : same + link to score-calling practice
/quiz/score-call   : endless generated questions, 3 misses
```

---

## UI Mockups

```
=== State 1: practice question ===      === State 2: answered wrong ===
┌──────────────────────────────┐        ┌──────────────────────────────┐
│ Practice 1 of 3, not counted │        │ Practice 1 of 3, not counted │
│   Singles: the score is      │        │   Singles: the score is      │
│            2-1               │        │            2-1               │
│ The serving side lost.       │        │ The serving side lost.       │
│ What's the next call?        │        │ What's the next call?        │
│ [ 1-3 ]  [ 1-2 ]  [ 2-1 ]    │        │ [1-3 x]  [1-2 ok]  (2-1)     │
│                              │        │ Incorrect. The answer is 1-2 │
│                              │        │ The receiver won but ...     │
│                              │        │ [      Next question      ]  │
└──────────────────────────────┘        └──────────────────────────────┘
                                                       │ later
                                                       ▼
=== State 3: scored question ===        === State 4: round over ===
┌──────────────────────────────┐        ┌──────────────────────────────┐
│ 2 correct · 3 more misses... │        │ 4 correct calls this round   │
│   Doubles: the score is      │        │ That's your best round ...   │
│           3-2-1              │        │ [        Try again        ]  │
│ The serving side won.        │  3     │ Most missed: side outs       │
│ What's the next call?        │ misses │   Review the serving rules   │
│ [3-2-1]  [5-2-1]  [4-2-1]    │ ─────► │ ┌──────────────────────────┐ │
│                              │        │ │ share text + link        │ │
│                [End round]   │        │ └──────────────────────────┘ │
│                              │        │ [      Share result       ]  │
└──────────────────────────────┘        └──────────────────────────────┘
```

---

## Architecture

```
┌──────────────────────────────────────────────┐
│ @pickball/core  reducer / resolveServeSide   │
└──────────────────────┬───────────────────────┘
                       ▼
┌──────────────────────────────────────────────┐
│ lib/quiz/score-call                          │
│   question.ts  legal rally -> question       │
│   session.ts   practice, misses, weakest     │
│   storage.ts   best round (localStorage)     │
└──────────────────────┬───────────────────────┘
                       ▼
┌──────────────────────────────────────────────┐
│ ScoreCallDrill ──► ScoreCallResult           │
│                      └► lib/share/share-text │
└──────────────────────┬───────────────────────┘
                       ▼
        /quiz/score-call   (static shell)
```

---

## Flow

```
first visit ──► practice x3 ──► scored questions ──► 3 misses ──► result
                                  ▲      │                          │
has best ─────────────────────────┤      └── End this round ───────►│
                                  │                                 │
                                  └────────── Try again ────────────┘
```
