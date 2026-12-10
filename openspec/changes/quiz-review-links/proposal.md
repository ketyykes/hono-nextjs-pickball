# Proposal: quiz-review-links

## Why

測驗結果頁（`nextjs-pickball/components/quiz/ResultScreen.tsx`）只顯示分數、鼓勵文字、「再試一次」與「回到指南」：看不到哪幾題答錯，也沒有通往對應規則的路徑，答錯的人只能從頭重讀整份指南或整份重考。使用者 2026-12-10 選入本批（`session-ops-runbook-p1-p7.md`「P3」，原點子編號 #15），並依裁決 D4 一併做「只重考錯題」——兩者都改同一個結果頁，拆開要改兩次。

## What Changes

- **題目標記指南段落**：中英題庫每一題新增必填欄位 `guideAnchor`（指南首頁的段落錨點，即 `nextjs-pickball/data/guide/tocItems.ts` 的 `id`）。25 題逐題人工對應到 8 個段落（`court`、`serve`、`scoring`、`fouls`、`kitchen`、`materials`、`specs`、`starter`），不以 id 前綴推導（7 題的前綴與最貼切的段落不一致，見 design D1）。新增資料守門測試：每題的錨點都存在於兩語系 `tocItems`、英文與中文逐題相同、且符合 design 的對應表。
- **結果頁列出錯題**：本輪有答錯時，結果頁在原有內容下方新增「答錯的題目」區塊，依作答順序列出每一題的題幹、使用者選的答案、正確答案與作答時的解說，並附「看規則」連結到 `/#<guideAnchor>`（英文語系為 `/en#<guideAnchor>`），連結經 `@/i18n/navigation` 的 `Link`、**另開分頁**（保留結果頁，讓使用者讀完規則還能看下一題或重考；design D4）。全部答對時不顯示此區塊，結果頁與變更前相同。
- **只重考錯題**：本輪有答錯時，結果頁在「再試一次」下方多一個「只重考錯題」按鈕，以本輪答錯的題目（作答順序不變、單選題選項重新洗牌）開始新的一輪；該輪的題號與分數分母都是該輪題數；結束後若仍有答錯，照樣列出並可再重考，直到全對為止。「再試一次」行為不變（從題庫重新抽 10 題）。
- **新增使用者可見文案**（`quiz` namespace，兩語系同 key）：`result.reviewHeading`、`result.yourAnswerLabel`、`result.correctAnswerLabel`、`result.reviewRuleLink`、`result.retryWrong`；解說標籤沿用既有 `explanationLabel`。`CLIENT_NAMESPACES.quiz` 已含 `quiz`，不需修改；不新增寫死漢字允許清單項目。
- 不新增相依；沒有 **BREAKING** 變更。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `quiz`：ADDED 五條 Requirement——「每題標記對應的指南段落」「測驗結束時列出本輪答錯的題目」「只重考本輪答錯的題目」「結果頁的錯題回顧與看規則連結」「結果頁的只重考錯題按鈕」；MODIFIED「測驗 UI 呈現」（結果頁的行動按鈕在有錯題時多一個「只重考錯題」，並另有錯題回顧區塊）。`i18n` 不需 delta（文案仍在既有 `quiz` namespace，`client-namespaces`、寫死漢字允許清單、語系前綴的 `Link` 規則皆不變；design D6）。

## Impact

- **產品程式碼**：
  - 修改 `nextjs-pickball/data/quiz/questions.ts`（型別加 `guideAnchor`、25 題各加一行）、`nextjs-pickball/data/quiz/questions.en.ts`（25 題各加一行）
  - 修改 `nextjs-pickball/hooks/useQuiz.ts`（記錄每題所選選項、回傳 `wrongAnswers`、新增 `retryWrong()`）
  - 新增 `nextjs-pickball/components/quiz/WrongAnswerReview.tsx`
  - 修改 `nextjs-pickball/components/quiz/ResultScreen.tsx`（選用 prop `onRetryWrong`）、`nextjs-pickball/components/quiz/QuizShell.tsx`（接線）、`nextjs-pickball/components/quiz/QuestionCard.tsx`（只把既有的 `getDisplayOptions` 改為具名匯出，供錯題回顧重用）
  - 修改 `nextjs-pickball/messages/zh-TW.json`、`nextjs-pickball/messages/en.json`（`quiz.result` 下新增 5 個 key）
- **測試**：
  - 新增單元測試 5 檔、17 個 it：`nextjs-pickball/data/quiz/guide-anchors.test.ts`（3）、`nextjs-pickball/hooks/useQuiz.review.test.ts`（6）、`nextjs-pickball/components/quiz/WrongAnswerReview.test.tsx`（4）、`nextjs-pickball/components/quiz/ResultScreen.retry-wrong.test.tsx`（2）、`nextjs-pickball/components/quiz/QuizShell.review.test.tsx`（2）
  - 修改既有 `nextjs-pickball/hooks/useQuiz.bank.test.ts`：只在檔內測試題庫補上必填的 `guideAnchor`，斷言與 it 名稱不動（design「既有測試檔變動清單」）
  - 新增 E2E 2 檔、3 個 test：`nextjs-pickball/tests/e2e/specs/quiz-review.spec.ts`（2 個，五個瀏覽器 project 各跑一次）、`nextjs-pickball/tests/e2e/i18n/quiz-review.spec.ts`（1 個）；`playwright test --list` 以 `main@83dc8e67` 的 1144 tests in 53 files 為底 **+11、+2 檔**（apply 前由 leader 依實測重算）
- **文件**：`nextjs-pickball/CLAUDE.md`「英文資料模組」一條補上 `guideAnchor` 與其守門測試；合併時把 design「新增翻譯用語」追加到 `docs/i18n-runbook-l1-l9.md`「術語表」。
- **不改**：`nextjs-pickball/i18n/**`（含 `client-namespaces.ts`、寫死漢字允許清單）、`nextjs-pickball/data/guide/**`、`nextjs-pickball/components/guide/**`（含 `Section` 的 `scroll-mt`）、`nextjs-pickball/app/**`、`playwright.config.ts`、既有 E2E、後端、核心套件、lockfile。無 migration、無遠端 CF 操作。
