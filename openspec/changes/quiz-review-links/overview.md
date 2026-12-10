# Overview: quiz-review-links

## Scope

測驗結果頁列出本輪答錯的題目（題幹、你的答案、正確答案、解說），每題附「看規則」連結，另開分頁到指南首頁對應段落；並提供「只重考錯題」，以本輪錯題開始新一輪，可一再重考直到全對。每一題以新欄位 `guideAnchor` 標記對應的指南段落，由資料守門測試保證兩語系一致且錨點存在。

**Size**: medium — 只影響 `quiz` 一個 capability，但 tasks 超過 20 項，且新增一個元件（`WrongAnswerReview`）與一個題目資料欄位。
**Frontend involved**: yes — 結果頁新增錯題回顧區塊與一個按鈕，需要 UI Mockups。
**DB schema touched**: no — 題庫是前端的 TS 資料模組，不碰後端與資料庫。
**Data migration**: no — 沒有使用者資料；測驗狀態只在記憶體。
**Cross-component flow**: yes — 作答、結束、重考是順序敏感的多步狀態轉移，且「看規則」會開新分頁進入另一個頁面並依錨點捲動。

---

## What Changes

- 題目資料（中英各 25 題）加必填欄位 `guideAnchor`，對應 8 個指南段落；新增資料守門測試
- `useQuiz` 記錄每題所選選項，回傳 `wrongAnswers`，新增 `retryWrong()`
- 新元件 `WrongAnswerReview`：錯題清單＋「看規則」連結（另開分頁）
- `ResultScreen` 選用 prop `onRetryWrong` → 「只重考錯題」按鈕
- `quiz` namespace 新增 5 個文案 key；不改 `i18n/**`、指南頁
- 新增 5 個單元測試檔（17 it）、2 個 E2E 檔（3 test，`--list` +11）

下圖對照結果頁在變更前後能做的事。

```
=== Before ===
result page : score, encouragement, [Try again], [Back to the guide]
wrong items : not shown (answers keep only true/false)
next step   : re-read the whole guide, or retake 10 random questions

=== After ===
result page : score, encouragement, [Try again],
              [Retry missed]  (only when this round has wrong answers),
              [Back to the guide]
              + "Questions you missed" list:
                question / your answer / correct answer / explanation
                [Read in the guide] -> new tab, /#<guideAnchor>
retry round : only the missed questions, same order, options reshuffled,
              score shown as correct / round size, repeat until all correct
all correct : identical to Before
```

---

## UI Mockups

結果頁在「有錯題」「重考中」「全部答對」三種狀態，以及點「看規則」後的新分頁。

```
=== State 1: round finished with 2 wrong answers ===

┌──────────────────────────────────────────────┐
│                    8 / 10                    │
│               correct answers                │
│     Nice work! A few more tries ... (icon)   │
│          [        Try again         ]        │  <- restart(): 10 new
│          [  Retry missed questions  ]        │  <- secondary, new
│          [    Back to the guide     ]        │  <- outline
│                                              │
│ Questions you missed                         │  <- h2, new section
│ 1. How far does the Kitchen extend ...?      │
│    Your answer: 1.83 m (6 ft)                │  <- red text
│    Correct answer: 2.13 m (7 ft)             │  <- green text
│    Explanation: The Kitchen extends ...      │
│    Read in the guide ↗                       │  <- /en#kitchen, new tab
│ 2. Players may step into the Kitchen ...     │
│    Your answer: True                         │
│    Correct answer: False                     │
│    Explanation: ...                          │
│    Read in the guide ↗                       │  <- /en#kitchen
└──────────────────────────────────────────────┘
              │
              │ tap [Retry missed questions]
              ▼

=== State 2: retry round ===

┌──────────────────────────────────────────────┐
│ ███████░░░░░░░░░░░░░░                        │
│ QUESTION 1 OF 2                              │  <- denominator = 2
│ How far does the Kitchen extend ...?         │
│ [ 3 m                                     ]  │  <- options reshuffled
│ [ 2.13 m (7 ft)                           ]  │
│ [ 1.83 m (6 ft)                           ]  │
│ [ 2.5 m                                   ]  │
└──────────────────────────────────────────────┘
              │
              │ answer both correctly, [See results]
              ▼

=== State 3: all correct (any round) ===

┌──────────────────────────────────────────────┐
│                    2 / 2                     │
│               correct answers                │
│   Amazing! You're already a rules expert     │
│          [        Try again         ]        │
│          [    Back to the guide     ]        │
└──────────────────────────────────────────────┘
   no "Retry missed" button, no missed list (same as Before)

=== State 4: new tab after [Read in the guide] ===

┌──────────────────────────────────────────────┐
│ navbar (fixed, 56px)                         │
│ TOC: Court Serve Scoring Faults Kitchen ...  │  <- fixed, ~52px
├──────────────────────────────────────────────┤
│   (section top padding, under the overlays)  │
│ KITCHEN RULES                                │  <- tag
│ The Kitchen isn't "off limits" ...           │  <- h3, must be visible
│ ...                                          │
└──────────────────────────────────────────────┘
   result tab stays open behind it
```

---

## Architecture

題目資料帶錨點，`useQuiz` 衍生錯題並處理重考，`QuizShell` 把兩者交給結果頁的兩個呈現元件；連結經 `@/i18n/navigation` 補語系前綴後另開分頁。

```
 server: app/[locale]/quiz/page.tsx
   getQuestionBank(locale) -> Question[] (each with guideAnchor)
                 │ props
                 ▼
 client: QuizClient -> QuizShell
                 │
                 ▼
 +------------------------------------------+
 | hooks/useQuiz.ts                         |
 |  state: questions, answers, choices(new) |
 |  derive: wrongAnswers (new)              |
 |  actions: selectOption, nextQuestion,    |
 |           restart, retryWrong (new)      |
 +---------------------+--------------------+
                       │ finished
          +------------+-------------+
          ▼                          ▼
 +-------------------+   +----------------------------+
 | ResultScreen      |   | WrongAnswerReview (new)    |
 |  onRetryWrong?    |   |  getDisplayOptions (from   |
 |  -> [Retry missed]|   |   QuestionCard, exported)  |
 +-------------------+   |  Link /#guideAnchor        |
                         |  target=_blank             |
                         +-------------+--------------+
                                       │ new tab
                                       ▼
                         +----------------------------+
                         | / or /en  #<guideAnchor>   |
                         |  Section scroll-mt-[70px]  |
                         |  (unchanged)               |
                         +----------------------------+

 guard: data/quiz/guide-anchors.test.ts
   QUESTION_BANK(_EN).guideAnchor ∈ tocItems ∩ tocItemsEn, zh == en
```

---

## Sequence Diagram

一輪有錯題的測驗：結束、看規則（另開分頁）、只重考錯題，直到全對。

```
User          QuizShell        useQuiz          Browser(new tab)
 │ answer x10    │                │                    │
 │──────────────►│ selectOption   │                    │
 │               │───────────────►│ answers+choices    │
 │               │ nextQuestion   │                    │
 │               │───────────────►│ phase=finished     │
 │               │ wrongAnswers   │                    │
 │               │◄───────────────│ (derived)          │
 │ result + list │                │                    │
 │◄──────────────│                │                    │
 │ Read in guide │                │                    │
 │╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌►│ load /#anchor
 │               │                │                    │ native scroll
 │               │                │                    │ (scroll-margin)
 │ Retry missed  │                │                    │
 │──────────────►│ retryWrong     │                    │
 │               │───────────────►│ guard: finished    │
 │               │                │   && wrong > 0     │
 │               │                │ questions = wrong  │
 │               │                │ (reshuffle opts)   │
 │ question 1/N  │                │                    │
 │◄──────────────│                │                    │
 │ ... until wrongAnswers is empty -> no Retry button  │
 │ Try again     │                │                    │
 │──────────────►│ restart        │                    │
 │               │───────────────►│ 10 new from bank   │
```
