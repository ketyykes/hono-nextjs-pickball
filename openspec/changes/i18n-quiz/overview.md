# Overview: i18n-quiz

## Scope

讓 `/en/quiz` 整頁（頁首、作答、結果與 25 道題庫）變成英文，`/quiz` 逐字不變；題庫改成「每語系一個資料模組、由 server 端選好傳給 client」，每頁只帶當前語系的題庫。

- **規模：medium**——影響 2 個 capability（`quiz`、`i18n`），新增 2 個模組（英文題庫、題庫選擇器），tasks 29 項，無新依賴。
- **前端需求：是**——測驗介面在英文語系的呈現（題號、選項、解說、按鈕、結果頁、手機寬度），附 UI Mockups。
- **資料庫結構：否**——不碰 D1、LocalStorage 與 API。
- **資料遷移：否**——題庫是靜態資料檔，沒有使用者資料。
- **跨元件流程：否**——資料流是單向的 server → client props，沒有非同步或多服務協作；以 Architecture 圖說明即可。

## What Changes

- 新增英文題庫 `data/quiz/questions.en.ts`（與中文逐題結構一致）與選擇器 `data/quiz/question-bank.ts`
- `page.tsx` 依語系選題庫 → `QuizClient` → `QuizShell` → `useQuiz(bank)`；client 端不再以值匯入題庫
- 測驗介面文案搬進 `quiz` namespace（題號 ICU 參數、答對題數 ICU plural）；新增 client 範圍 `quiz`
- `hardcodedHan` 允許清單移除三個 `i18n-quiz` 項目，中文題庫收窄為逐檔永久項目
- 既有測試只改 `useQuiz.test.ts` 的 16 處呼叫

下圖對照題庫從哪裡進入 client 的前後差異。

```
Before                                   After
------                                   -----
page.tsx (server)                        page.tsx (server)
  └─ QuizClient                            ├─ getQuestionBank(locale)
       └─ QuizShell                        │     ├─ "zh-TW" -> QUESTION_BANK
            └─ useQuiz()                   │     └─ "en"    -> QUESTION_BANK_EN
                 └─ import QUESTION_BANK   └─ <Provider quiz>
                    (zh only, in JS)             └─ QuizClient(questionBank)
                                                      └─ QuizShell(questionBank)
UI text: hardcoded zh                                      └─ useQuiz(bank)
                                         UI text: messages quiz.* (zh / en)
```

## UI Mockups

英文語系下測驗頁的三個狀態（中文語系的版面與文字不變）。

```
=== State 1: answering (/en/quiz) ===
┌──────────────────────────────────────────────┐
│ Rules Quiz                                   │ ← quiz.heading (h1)
│ Answer 10 random questions to test your      │ ← quiz.intro
│ knowledge of pickleball rules                │
│ ████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │ ← progress bar
│ QUESTION 3 OF 10                             │ ← quiz.progress
│ Stepping into the Kitchen (Non-Volley Zone)  │ ← QUESTION_BANK_EN text
│ is a fault whether or not the player is      │
│ volleying.                                   │
│ [True                                      ] │ ← quiz.trueOption
│ [False                                     ] │ ← quiz.falseOption
└──────────────────────────────────────────────┘
        │ click an option
        ▼
=== State 2: revealed ===
┌──────────────────────────────────────────────┐
│ QUESTION 3 OF 10                             │
│ ...question text...                          │
│ [True   ] (red: selected, wrong)             │
│ [False  ] (green: correct)                   │
│ ┌──────────────────────────────────────────┐ │
│ │ Explanation: It is only a fault to step  │ │ ← quiz.explanationLabel
│ │ into or touch the Kitchen while ...      │ │   + explanation
│ └──────────────────────────────────────────┘ │
│                             [Next question]  │ ← or [See results] on Q10
└──────────────────────────────────────────────┘
        │ after question 10, click [See results]
        ▼
=== State 3: finished ===
┌──────────────────────────────────────────────┐
│                  7 / 10                      │
│              correct answers                 │ ← plural: 1 -> answer
│   Nice work! A few more tries and you'll     │ ← encouragementMedium
│   have the rules down  (icon)                │
│          [Try again]                         │ ← result.retry
│          [Back to the guide]                 │ ← Link -> /en
└──────────────────────────────────────────────┘
  375px wide: no horizontal scroll in State 2 and State 3
```

## Architecture

模組與資料流：翻譯由 server 端挑出 `quiz` namespace 交給巢狀 provider，題庫由 server 端選定後以 props 往下傳；client 端模組對 `data/quiz/` 只有型別相依。

```
 messages/{zh-TW,en}.json             data/quiz/
   quiz.* (meta, heading,               questions.ts      (zh, unchanged)
   progress, result.*)                  questions.en.ts   (new, en)
        │                               question-bank.ts  (new, server only)
        │ getMessages()                        │
        ▼                                      │ getQuestionBank(locale)
 app/[locale]/quiz/page.tsx (server) ◄─────────┘
   │ getTranslations -> h1, intro
   │ pickMessages(CLIENT_NAMESPACES.quiz = ["quiz"])
   ▼
 <NextIntlClientProvider messages={quiz}>
   QuizClient (client, dynamic ssr:false)
     QuizShell(questionBank)
       useQuiz(bank) ── draws 10, restart redraws from same bank
       QuestionCard ── useTranslations("quiz")
       ResultScreen ── useTranslations("quiz"), Link "/" -> /en
                         (type-only imports from data/quiz/*)
```
