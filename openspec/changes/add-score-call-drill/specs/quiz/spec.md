# Specification: quiz

## ADDED Requirements

### Requirement: 測驗頁提供前往報分練習的入口

`/quiz` SHALL 在標題說明之後、測驗內容之前顯示一個前往 `/quiz/score-call` 的連結，文字取自 `quiz.scoreCall.entryLink`，以 `@/i18n/navigation` 的 `Link` 渲染，位置在球友類型測驗的連結之後。`/quiz` 既有的測驗內容與另外兩個入口 SHALL NOT 改變。

#### Scenario: 測驗頁的報分練習連結

- **WHEN** 以 `zh-TW` 與 `en` 各渲染一次測驗頁
- **THEN** `main` 內恰有一個 `href` 為 `/quiz/score-call` 的連結（語系前綴由 `Link` 補上，單元測試替身不補），名稱為該語系的 `quiz.scoreCall.entryLink`，位置在 `/quiz/type` 的連結之後、測驗內容之前
- **驗收**：`nextjs-pickball/app/[locale]/quiz/score-call-entry.test.tsx`，it 名稱「測驗頁在球友類型測驗連結之後提供前往報分練習的連結」
