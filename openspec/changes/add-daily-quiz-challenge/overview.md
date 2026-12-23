# Overview: add-daily-quiz-challenge

## Scope

新增 `/quiz/daily`：每天 5 題規則題，全站同一天題目相同。完成後可分享不洩漏題目的文字成績，並累積連續天數；紀錄只存在這台裝置。原本的隨機 10 題保留為練習。

**Size**: large — 影響三個 capability（一個全新）、tasks 超過 20 項；沒有新依賴。
**Frontend involved**: yes — 新頁面、測驗頁入口、結果頁內容。
**DB schema touched**: no — 只用 `localStorage`。
**Data migration**: no — 新的儲存 key，沒有舊資料。
**Cross-component flow**: yes — 日期、題組、作答、保存與分享有先後順序。

---

## What Changes

- 以台北時間日期決定編號與題目，中英相同
- 選完第 5 題即記錄；當天再進來只看成績
- 結果頁顯示連續天數、分享內容與練習連結
- `/quiz` 加入口；新頁列入網站地圖
- `useQuiz` 可接受出題函式，預設行為不變

```
=== Before ===
/quiz        : 10 random questions, in memory only
result       : score, wrong answers, retry

=== After ===
/quiz        : same as before + link to the daily challenge
/quiz/daily  : 5 fixed questions per day, one attempt
result       : score, streak, share text, wrong answers (no retry)
```

---

## UI Mockups

第一次進入、完成後，以及當天再次進入的畫面。

```
=== State 1: answering ===

┌──────────────────────────────────────────┐
│ Daily Rules Challenge                    │
│ Five questions a day, the same for ...   │
│ Your record is saved only in this ...    │
│                                          │
│ Daily Challenge #42   6-day streak       │  <- streak only if > 0
│ ██████░░░░░░░░░░                         │
│ QUESTION 2 OF 5                          │
│ How deep is the Kitchen?                 │
│ [ option                               ] │
│ [ option                               ] │
└──────────────────────────────────────────┘
              │
              │ answer question 5 (saved here),
              │ then press [See results]
              ▼

=== State 2: result (also shown on revisit the same day) ===

┌──────────────────────────────────────────┐
│ Daily Challenge #42   7-day streak       │
│                 4 / 5                    │
│             correct answers              │
│                                          │
│ Current streak: 7 days · Best: 9 days    │
│ ┌──────────────────────────────────────┐ │
│ │ Pickleball Daily Challenge #42 4/5   │ │  <- selectable
│ │ · 7-day streak                       │ │
│ │ ■■□■■                                │ │
│ │ https://.../en/quiz/daily            │ │
│ └──────────────────────────────────────┘ │
│ [ Share result                         ] │
│ Copied. Paste it into your group chat.   │  <- role=status
│ [ Practice 10 random questions         ] │
│ Come back tomorrow!                      │
│                                          │
│ [ Open scoreboard ]                      │  <- shared buttons
│ [ Back to the guide   ]                  │
│                                          │
│ Wrong answers (1) + rule links           │
└──────────────────────────────────────────┘
              │
              │ next day (Taipei midnight), reload
              ▼
        State 1 with challenge #43
```

---

## Architecture

題目、紀錄與畫面分開；兩條路徑共用同一個 `QuizShell`。

```
 quiz/page.tsx ── QuizClient ─────────────► QuizShell
                                              ▲   │
 quiz/daily/page.tsx                          │   ▼
    │ bank by locale                          │ useQuiz(bank, create?)
    ▼                                         │
 DailyQuizClient (ssr: false)                 │ challenge
    ▼                                         │
 DailyChallenge ──────────────────────────────┘
    │        │
    │        └── DailyResultSummary ── lib/share/share-text
    ├── daily/challenge   date -> number -> 5 questions
    ├── daily/record      streak rules (pure)
    └── daily/storage     localStorage quiz:daily:v1
```

---

## Sequence Diagram

從開啟頁面到分享的順序。

```
User      DailyChallenge     QuizShell      storage      share-text
 │ open        │                 │             │             │
 │────────────►│ number = f(now) │             │             │
 │             │ load ────────────────────────►│             │
 │             │ not done today  │             │             │
 │             │────────────────►│             │             │
 │ answer 1..5 │                 │             │             │
 │──────────────────────────────►│             │             │
 │             │ onComplete      │             │             │
 │             │◄────────────────│             │             │
 │             │ load, record, save ──────────►│             │
 │ see results │                 │             │             │
 │──────────────────────────────►│             │             │
 │             │ renderSummary   │             │             │
 │             │◄────────────────│             │             │
 │ share       │                 │             │             │
 │────────────►│ shareText ─────────────────────────────────►│
 │ sheet, or "copied" message    │             │             │
```
