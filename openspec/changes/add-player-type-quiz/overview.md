# Overview: add-player-type-quiz

## Scope

新增趣味測驗 `/quiz/type`：8 題球場情境，結果是六種「廚房人格」之一。每一型有可分享、可搜尋的公開結果頁，兩語系共 12 頁。

**Size**: large — 影響三個 capability（一個全新）、tasks 超過 20 項；沒有新依賴，也不跨服務。
**Frontend involved**: yes — 測驗頁、結果頁、測驗頁入口。
**DB schema touched**: no — 作答只留在記憶體。
**Data migration**: no — 沒有儲存任何資料。
**Cross-component flow**: yes — 作答、計分、換頁、分享有先後順序。

---

## What Changes

- 新增測驗頁、六型結果頁與分享按鈕
- 計分為純函式，權重平衡，同分由最後一題往前比
- `/quiz` 加入口；新頁列入網站地圖（20 變 34 個網址）
- 中英文案各 100 個 key，兩語系各自寫語氣

```
=== Before ===
/quiz              : rules quiz + daily challenge link

=== After ===
/quiz              : same + link to the type quiz
/quiz/type         : 8 situations, 3 options each, nothing saved
/quiz/type/<slug>  : 6 public result pages per language (static)
```

---

## UI Mockups

作答、完成與結果頁的畫面。

```
=== State 1: first question ===

┌──────────────────────────────────────────┐
│ What's Your Pickleball Type?             │
│ Every court has a Kitchen ...            │
│ Just for fun. This isn't a skill ...     │
│                                          │
│ ░░░░░░░░░░░░░░░░                         │
│ QUESTION 1 OF 8                          │
│ It's warm-up time. What are you ...      │
│ [ Ripping drives from the baseline ... ] │
│ [ Dinking at the Kitchen line ...      ] │
│ [ Rallying politely while noting ...   ] │
└──────────────────────────────────────────┘
              │
              │ choose an option (no "next" button)
              ▼

=== State 2: later questions ===

┌──────────────────────────────────────────┐
│ ████░░░░░░░░░░░░                         │
│ QUESTION 3 OF 8                          │  ← focus on heading
│ You've called the score ...              │
│ [ option                               ] │
│ [ option                               ] │
│ [ option                               ] │
│ Previous question                        │  ← goes back one step
└──────────────────────────────────────────┘
              │
              │ choose an option on question 8
              ▼

=== State 3: moving to the result ===

┌──────────────────────────────────────────┐
│ QUESTION 8 OF 8                          │
│ [ option ] (disabled)                    │
│ Plating your result                      │  ← role=status
└──────────────────────────────────────────┘
              │
              ▼

=== State 4: result page /en/quiz/type/dishwasher ===

┌──────────────────────────────────────────┐
│ What's Your Pickleball Type?             │
│ The Dishwasher                           │
│ Send me your worst. It's coming back ... │
│                                          │
│ You on the court        ...              │
│ Signature dish          ...              │
│ Needs a pinch of salt   ...              │
│ ┌──────────────────────────────────────┐ │
│ │ Pairs well with                      │ │
│ │ The Pizza Tosser                     │ │  ← link to that type
│ │ One lob from your partner ...        │ │
│ └──────────────────────────────────────┘ │
│        [ Share with friends ]            │
│        Copied. Paste it into ...         │  ← role=status
│        [ Find my type       ]            │
│ See the dos and don'ts                   │  ← link to the guide
│ Just for fun. This isn't a skill ...     │
└──────────────────────────────────────────┘
```

---

## Architecture

題目與型別說明只在伺服器端讀取；瀏覽器只拿到題目文字與計分模組。

```
 messages: typeQuiz, playerTypes (server only)      messages: quiz (client)
        │                    │                              │
        ▼                    ▼                              │
 quiz/type/page.tsx   quiz/type/[slug]/page.tsx             │
        │ question text      │ share text, slug             │
        ▼                    ▼                              │
 PlayerTypeQuiz       PlayerTypeActions ◄───────────────────┤
        │  ▲                 │                              │
        │  └─────────────────┼──────────────────────────────┘
        ▼                    ▼
 lib/quiz/player-type   lib/share/share-text
   weights, scoring       system share or copy
   slugs, partners
```

---

## Sequence Diagram

從作答到分享的順序。

```
User        PlayerTypeQuiz     player-type      result page     share-text
 │ option 1..7   │                  │                │               │
 │──────────────►│ next question    │                │               │
 │ option 8      │                  │                │               │
 │──────────────►│ resolve(answers) │                │               │
 │               │─────────────────►│                │               │
 │               │◄─────────────────│ type           │               │
 │               │ push /quiz/type/<slug>            │               │
 │               │──────────────────────────────────►│               │
 │ share         │                  │                │               │
 │──────────────────────────────────────────────────►│ text + url    │
 │               │                  │                │──────────────►│
 │ share sheet, or "copied" message │                │◄──────────────│
```

---

## Task Tree

各組依序進行，後一組用到前一組的模組。

```
1. Baseline and spec re-check (coordinator)
2. Scoring (lib/quiz/player-type)
3. Client components (depends on 2)
├── PlayerTypeQuiz
└── PlayerTypeActions
4. Pages, metadata, sitemap (depends on 3)
├── /quiz/type and /quiz/type/[slug]
└── entry link on /quiz
5. E2E specs and docs (depends on 4)
6. Reviews (coordinator)
7. Acceptance, merge, archive (coordinator)
```

---

## Cross-Cutting Impact

| File / module | Change kind | Risk |
|---------------|-------------|------|
| `lib/quiz/player-type.ts` | new | low |
| `components/quiz/PlayerType*.tsx` | new | low |
| `app/[locale]/quiz/type/**` | new | medium |
| `app/[locale]/quiz/page.tsx` | modify (one link) | low |
| `i18n/seo.ts`, `i18n/page-metadata.ts` | modify | low |
| `messages/*.json` | modify (100 keys each) | medium |
