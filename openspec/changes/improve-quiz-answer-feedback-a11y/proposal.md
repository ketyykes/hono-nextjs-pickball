# Proposal: improve-quiz-answer-feedback-a11y

## Why

測驗揭曉答案後只用綠色、紅色與半透明區分選項（`nextjs-pickball/components/quiz/QuestionCard.tsx`），色覺異常者難以分辨自己是否答對；解說出現時讀屏收不到通知；按下選項後所有選項變成 `disabled`、「下一題」按下後隨即卸載，鍵盤焦點每題都可能遺失。這是 2026-12-23 本站稽核第 8 項，範圍集中在題目卡與測驗外殼；後續的每日挑戰會重用同一張題目卡，先修好可一併受益。

以上由讀程式碼判斷，提案時未以讀屏或實機操作驗證。

## What Changes

- **選項的文字標示**：揭曉後，正確選項右側顯示勾號與「正確答案」，所選的錯誤選項右側顯示叉號與「你的答案」；答對時只標示「正確答案」。作答前的畫面不變，配色不變。
- **作答結果主動告知**：解說區改為 `role="status"`，內容先寫「答對了」或「答錯了」，再接原有解說。
- **已揭曉的選項保留焦點**：以 `aria-disabled` 取代 `disabled`；再次點擊仍由 `useQuiz` 既有的守衛擋下。
- **換題與進入結果頁時移動焦點**：按「下一題」後焦點移到新題目標題；按「看結果」後移到分數區；結果頁按「再試一次」「只重考錯題」後移到第一題標題（同一個遺失焦點的問題，同一段程式處理）。首次載入不移動焦點。目標不會被固定導覽列蓋住。
- **語意**：進度條加 `role="progressbar"`、名稱與已作答題數；測驗頁外層由 `div` 改為 `main`。
- **新增文案**（`quiz` namespace，兩語系同 key）：`correctAnswerBadge`、`yourAnswerBadge`、`correctFeedback`、`incorrectFeedback`、`progressBarLabel`、`result.scoreSummary`。
- 不新增相依；沒有 **BREAKING** 變更。

不做：改抽題、計分與題庫；調整配色；其他頁面的 skip link、`main` 或 `h1`。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `quiz`：
  - ADDED「作答回饋不只靠顏色並主動告知」「作答與換題保住鍵盤焦點」「測驗進度條與主要內容區域的語意」
  - MODIFIED「測驗 UI 呈現」（揭曉後的文字標示；進度的敘述改為實際行為——主 spec 寫「進度條顯示 `3 / 10`」，實作一直是題號文字「第 3 題，共 10 題」加上長條）
  - MODIFIED「測驗介面依語系呈現」（解說區先寫作答結果；移除「測驗頁沒有 `main` landmark」）

`i18n` 不需 delta：文案都在既有的 `quiz` namespace，`CLIENT_NAMESPACES.quiz` 已涵蓋，寫死漢字允許清單不變。

## Impact

- **產品程式碼**（修改 6）：`nextjs-pickball/components/quiz/QuestionCard.tsx`、`QuizShell.tsx`、`ResultScreen.tsx`；`nextjs-pickball/app/[locale]/quiz/page.tsx`；`nextjs-pickball/messages/zh-TW.json`、`en.json`
- **測試**（新增 5）：`nextjs-pickball/components/quiz/QuestionCard.feedback.test.tsx`、`QuizShell.progress.test.tsx`、`QuizShell.focus.test.tsx`；`nextjs-pickball/app/[locale]/quiz/page.test.tsx`；`nextjs-pickball/tests/e2e/specs/quiz-feedback.spec.ts`
- **既有測試**（修改 1，只改註解）：`nextjs-pickball/tests/e2e/i18n/quiz.spec.ts`
- **不動**：`hooks/**`、`data/**`、`i18n/**`、`app/globals.css`、後端、核心套件、資料庫、部署設定、`package.json`
- **合併後**：術語表 `docs/i18n-runbook-l1-l9.md` 追加兩列（design「新增翻譯用語」）
- **與同批 change 的關係**：`add-daily-quiz-challenge` 會重用 `QuestionCard`；本 change 的新 prop 為選用，不構成硬相依
