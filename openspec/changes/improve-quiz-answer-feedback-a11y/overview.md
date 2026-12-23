# Overview: improve-quiz-answer-feedback-a11y

## Scope

測驗揭曉後，選項用文字與圖示標出「正確答案」「你的答案」，解說前先寫「答對了」或「答錯了」並主動通知讀屏。換題、看結果與重新開始時，鍵盤焦點會移到新內容的開頭。進度條與測驗頁補上語意。

**Size**: medium — 只影響 `quiz` 一個 capability、無新依賴，但含驗收的 tasks 超過 8 項。
**Frontend involved**: yes — 題目卡揭曉後的畫面改變。
**DB schema touched**: no — 只改前端。
**Data migration**: no — 沒有資料變更。
**Cross-component flow**: yes — 狀態改變、按鈕卸載、焦點移動有先後順序。

---

## What Changes

- 揭曉後的選項加文字標示，改用 `aria-disabled`
- 解說區改為常駐的 `role="status"`，先寫作答結果
- 換題與進出結果頁時移動焦點，並避開固定導覽列
- 進度條加 `progressbar` 語意，頁面外層改為 `main`
- 新增 6 個翻譯 key、4 個單元測試檔、1 個 E2E 檔

下圖對照揭曉與換題時的行為。

```
=== Before ===
reveal      : color only, every option disabled (focus may be lost)
explanation : plain div, not announced
next / result / retry : pressed button unmounts, focus drops to body

=== After ===
reveal      : color + icon + text, options aria-disabled (focus kept)
explanation : role=status, "Correct" / "Incorrect" first
next / retry : focus -> question heading
see results  : focus -> score group
```

---

## UI Mockups

同一題在作答前、答錯與答對三種狀態，以及換題後的焦點位置。

```
=== State 1: answering (same as before) ===

┌──────────────────────────────────────────┐
│ ████░░░░░░░░░░░░                         │  <- role=progressbar
│ QUESTION 3 OF 10                         │
│ How deep is the Kitchen?                 │  <- h2, tabindex=-1
│ [ 3 m                                  ] │
│ [ 2.5 m                                ] │
│ [ 2.13 m (7 ft)                        ] │
│ [ 1.83 m (6 ft)                        ] │
└──────────────────────────────────────────┘
              │
              │ press Enter on the first option
              ▼

=== State 2: revealed, wrong answer ===

┌──────────────────────────────────────────┐
│ [ 3 m                    x Your answer ] │  <- red, focus stays here
│ [ 2.5 m                           ░░░░ ] │
│ [ 2.13 m (7 ft)   check Correct answer ] │  <- green
│ [ 1.83 m (6 ft)                   ░░░░ ] │
│ ┌──────────────────────────────────────┐ │
│ │ Incorrect                            │ │  <- role=status, announced
│ │ Explanation: The Kitchen extends ... │ │
│ └──────────────────────────────────────┘ │
│                        [ Next question ] │
└──────────────────────────────────────────┘

=== State 2b: revealed, right answer ===

┌──────────────────────────────────────────┐
│ [ 2.13 m (7 ft)   check Correct answer ] │  <- the only mark
│ ┌──────────────────────────────────────┐ │
│ │ Correct                              │ │
│ │ Explanation: The Kitchen extends ... │ │
│ └──────────────────────────────────────┘ │
└──────────────────────────────────────────┘
              │
              │ press Enter on [Next question]
              ▼

=== State 3: next question ===

┌──────────────────────────────────────────┐
│ navbar (fixed, 56px)                     │
│ ██████░░░░░░░░░░                         │
│ QUESTION 4 OF 10                         │
│ > When must the ball bounce? <           │  <- focused, not covered
│ [ ...                                  ] │
└──────────────────────────────────────────┘
              │
              │ [See results] on the last question
              ▼

=== State 4: result ===

┌──────────────────────────────────────────┐
│ > 8 / 10  correct answers <              │  <- focused group,
│                                          │     "8 of 10 correct"
│ [ Try again ] [ Retry missed questions ] │
└──────────────────────────────────────────┘
```

---

## Architecture

`useQuiz` 不變；焦點由 `QuizShell` 統一處理，兩個子元件只提供可聚焦的目標。

```
 page.tsx  <main>
    │
    ▼
 QuizShell ── useQuiz (unchanged, still guards re-select)
    │  progressbar
    │  effect: view changed? -> focus + scrollIntoView
    ├── QuestionCard   headingRef -> h2
    │      options: aria-disabled + badge
    │      role=status: result + explanation
    └── ResultScreen   scoreRef -> group
```

---

## Sequence Diagram

從選答到下一題的順序；進出結果頁時相同，只有目標不同。

```
User            QuestionCard        QuizShell          useQuiz
 │ Enter (option)     │                 │                 │
 │───────────────────►│ onSelect        │                 │
 │                    │──────────────────────────────────►│
 │                    │ render revealed │◄────────────────│
 │ focus stays, status announced        │                 │
 │ Enter (next)       │                 │                 │
 │───────────────────►│ onNext          │                 │
 │                    │──────────────────────────────────►│
 │                    │ button unmounts │◄────────────────│
 │                    │                 │ effect: new id  │
 │                    │ h2.focus()      │                 │
 │                    │◄────────────────│                 │
 │ heading announced  │                 │                 │
```
