# Specification: quiz

## ADDED Requirements

### Requirement: 測驗頁提供前往每日挑戰的入口

`/quiz` SHALL 在標題說明之後、測驗內容之前顯示一個前往 `/quiz/daily` 的連結，文字取自 `quiz.daily.entryLink`，以 `@/i18n/navigation` 的 `Link` 渲染（英文語系導向 `/en/quiz/daily`）。`/quiz` 既有的隨機 10 題行為 SHALL NOT 改變。

#### Scenario: 測驗頁的每日挑戰連結

- **WHEN** 以 `zh-TW` 與 `en` 各渲染一次測驗頁
- **THEN** `main` 內恰有一個 `href` 為 `/quiz/daily` 的連結（語系前綴由 `Link` 補上，單元測試替身不補），名稱為該語系的 `quiz.daily.entryLink`，位置在標題說明之後、測驗內容之前
- **驗收**：`nextjs-pickball/app/[locale]/quiz/daily-entry.test.tsx`，it 名稱「測驗頁在標題說明之後提供前往每日挑戰的連結」

### Requirement: `useQuiz` 可由呼叫端提供出題函式

`useQuiz` SHALL 接受選用的第二個參數 `createQuestions(bank)`。提供時，初始化與 `restart()` MUST 以它回傳的題組作答，不另抽題或洗牌，題數以題組為準；未提供時的行為 MUST 與「抽題與洗牌」相同。選用的第三個參數 `initialChoices` 為已選的索引，提供時 MUST 從下一題接續，`restart()` 不沿用。hook 另 SHALL 回傳 `choices`（每題所選的選項索引，與 `answers` 平行）。

#### Scenario: 由呼叫端提供出題函式

- **GIVEN** 一個固定回傳 3 題題組的 `createQuestions`
- **WHEN** 呼叫 `useQuiz(bank, createQuestions)`，答完 3 題（第 2 題選錯）後呼叫 `restart()`
- **THEN** 初始化與 `restart()` 後的 `questions` 皆為該題組，`createQuestions` 收到的就是傳入的 `bank`；第 3 題 `nextQuestion()` 後 `phase` 為 `finished`，`choices` 為 3 題所選的索引；`restart()` 後 `choices` 為空
- **驗收**：`nextjs-pickball/hooks/useQuiz.custom-questions.test.ts`，it 名稱「提供出題函式時以其題組出題，重新開始時再次使用」

#### Scenario: 由已選的索引接續

- **GIVEN** 3 題題組，`initialChoices` 為前 2 題所選的索引，第 2 題選錯
- **WHEN** 呼叫 `useQuiz(bank, createQuestions, initialChoices)`，再呼叫 `restart()`
- **THEN** 初始為第 3 題的 `answering`，`answers` 為對、錯；`restart()` 後為第 1 題且 `answers`、`choices` 為空
- **驗收**：`nextjs-pickball/hooks/useQuiz.custom-questions.test.ts`，it 名稱「提供已選的索引時從下一題接續，重新開始時不沿用」
