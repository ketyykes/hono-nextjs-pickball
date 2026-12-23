# Specification: quiz

## ADDED Requirements

### Requirement: 測驗頁提供前往球友類型測驗的入口

`/quiz` SHALL 在標題說明之後、測驗內容之前顯示一個前往 `/quiz/type` 的連結，文字取自 `quiz.type.entryLink`，以 `@/i18n/navigation` 的 `Link` 渲染（英文語系導向 `/en/quiz/type`），位置在每日挑戰的連結之後。`/quiz` 既有的測驗內容與每日挑戰的連結 SHALL NOT 改變。

#### Scenario: 測驗頁的球友類型測驗連結

- **WHEN** 以 `zh-TW` 與 `en` 各渲染一次測驗頁
- **THEN** `main` 內恰有一個 `href` 為 `/quiz/type` 的連結（語系前綴由 `Link` 補上，單元測試替身不補），名稱為該語系的 `quiz.type.entryLink`，位置在 `/quiz/daily` 的連結之後
- **驗收**：`nextjs-pickball/app/[locale]/quiz/type-entry.test.tsx`，it 名稱「測驗頁在每日挑戰連結之後提供前往球友類型測驗的連結」
