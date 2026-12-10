# Specification: quiz

## ADDED Requirements

### Requirement: 每題標記對應的指南段落

中文題庫 `QUESTION_BANK` 與英文題庫 `QUESTION_BANK_EN` 的每一題 SHALL 帶必填欄位 `guideAnchor`：結果頁「看規則」要前往的指南首頁段落錨點。其值 MUST 同時是 `nextjs-pickball/data/guide/tocItems.ts` 的 `tocItems` 與 `nextjs-pickball/data/guide/tocItems.en.ts` 的 `tocItemsEn` 中的 `id`；英文題庫同一題的 `guideAnchor` MUST 與中文題庫相同。對應依題目實際考的規則決定，SHALL NOT 由題目 `id` 的前綴推導。資料守門測試 MUST 同時驗證兩個語系的題庫與目錄。

#### Scenario: 每題的指南錨點都存在於兩語系的指南目錄

- **WHEN** 走訪 `QUESTION_BANK` 與 `QUESTION_BANK_EN` 的每一題
- **THEN** 每題的 `guideAnchor` 為非空字串，且同時出現在 `tocItems` 與 `tocItemsEn` 的 `id` 集合中；不符者以「語系 題目 id: 值」列出並失敗
- **驗收**：`nextjs-pickball/data/quiz/guide-anchors.test.ts`，it 名稱「每一題的指南錨點都存在於兩語系的指南目錄」

#### Scenario: 英文題庫的指南錨點與中文題庫逐題相同

- **WHEN** 以題目 `id` 逐題比對兩個題庫
- **THEN** 中文題庫每題的 `guideAnchor` 為非空字串，英文題庫同 `id` 題目的 `guideAnchor` 與其相同
- **驗收**：`nextjs-pickball/data/quiz/guide-anchors.test.ts`，it 名稱「英文題庫每一題的指南錨點與中文題庫相同」

#### Scenario: 題目依考的規則對應到指南段落

- **WHEN** 讀取中文題庫每一題的 `guideAnchor`
- **THEN** 恰為：`court-01`、`court-03`、`court-04`、`foul-01` → `court`；`court-02`、`foul-02`、`foul-05` → `kitchen`；`serve-01`～`serve-05`、`foul-04` → `serve`；`score-01`～`score-04` → `scoring`；`foul-03`、`two-bounce-01`～`two-bounce-03` → `fouls`；`equip-01` → `materials`；`equip-03` → `specs`；`equip-02`、`equip-04` → `starter`
- **驗收**：`nextjs-pickball/data/quiz/guide-anchors.test.ts`，it 名稱「每一題的指南錨點符合題目與指南段落的對應表」

### Requirement: 測驗結束時列出本輪答錯的題目

`useQuiz` SHALL 記錄本輪每一題所選的選項索引，並回傳 `wrongAnswers`：本輪已作答且答錯的題目，依作答順序排列，每筆為 `{ question, selectedOption }`（`question` 為 `questions` 中的同一個物件，`selectedOption` 為作答時所選的索引）。答對的題目 SHALL NOT 出現在其中；本輪全部答對時為空陣列。`restart()` 與開始新的一輪時 MUST 清空所選記錄。`answers`、`selectedOption` 的既有語意不變，分數仍由 UI 層自 `answers` 推導。

#### Scenario: 依作答順序列出答錯的題目與所選選項

- **GIVEN** 以檔內 12 題測試題庫呼叫 `useQuiz`
- **WHEN** 第 1、3 題選錯誤選項、其餘各題選正解，答完 10 題進入 `finished`
- **THEN** `wrongAnswers` 長度為 2，依序為第 1、3 題（`question` 與 `questions[0]`、`questions[2]` 為同一物件），`selectedOption` 為當時所選的索引；答對的題目不在其中
- **驗收**：`nextjs-pickball/hooks/useQuiz.review.test.ts`，it 名稱「結束時依作答順序列出答錯的題目與所選選項」

#### Scenario: 全部答對時沒有錯題

- **WHEN** 10 題皆選正解並進入 `finished`
- **THEN** `wrongAnswers` 為空陣列
- **驗收**：`nextjs-pickball/hooks/useQuiz.review.test.ts`，it 名稱「全部答對時沒有錯題」

### Requirement: 只重考本輪答錯的題目

`useQuiz` SHALL 提供 `retryWrong()`：只在 `phase` 為 `finished` 且 `wrongAnswers` 不為空時生效，否則 MUST 為 no-op。生效時以本輪答錯的題目依原順序開始新的一輪：單選題的選項重新洗牌並同步 `shuffledCorrectIndex`，是非題不變；`currentIndex` 歸零、`phase` 為 `answering`、`selectedOption` 為 `null`，`answers` 與所選記錄清空。新一輪的題數即題號與分數的分母；結束後再答錯的題目照樣列入 `wrongAnswers`，可再次 `retryWrong()`。`restart()` 行為不變，一律從題庫重新抽 10 題。

#### Scenario: 只重考錯題以本輪答錯的題目開始新一輪

- **GIVEN** 以檔內測試題庫作答，第 2、5、8 題答錯後進入 `finished`
- **WHEN** 呼叫 `retryWrong()`
- **THEN** `questions` 依序為這 3 題（`id` 相同）；`currentIndex` 為 0、`phase` 為 `answering`、`selectedOption` 為 `null`，`answers` 與 `wrongAnswers` 皆為空；單選題的選項集合與重考前相同且 `options[shuffledCorrectIndex]` 仍是正解文字，是非題的 `shuffledCorrectIndex` 不變
- **驗收**：`nextjs-pickball/hooks/useQuiz.review.test.ts`，it 名稱「只重考錯題以本輪答錯的題目開始新一輪」

#### Scenario: 重考輪結束後只列出再次答錯的題目並可再重考

- **GIVEN** 已以 3 題錯題開始重考輪
- **WHEN** 第 1、3 題再答錯、第 2 題答對並進入 `finished`，再呼叫 `retryWrong()`
- **THEN** 進入 `finished` 時 `wrongAnswers` 依序為第 1、3 題；重考後 `questions` 依序為這 2 題
- **驗收**：`nextjs-pickball/hooks/useQuiz.review.test.ts`，it 名稱「重考輪結束後只列出再次答錯的題目，且可再重考」

#### Scenario: 尚未結束或沒有錯題時不能只重考錯題

- **WHEN** 作答中（`phase` 為 `answering`）呼叫 `retryWrong()`；以及 10 題全部答對進入 `finished` 後呼叫 `retryWrong()`
- **THEN** 兩次呼叫後題目的 `id` 與順序、`currentIndex`、`phase` 皆與呼叫前相同
- **驗收**：`nextjs-pickball/hooks/useQuiz.review.test.ts`，it 名稱「尚未結束或沒有錯題時只重考錯題不動作」

#### Scenario: 重考錯題後再試一次仍從題庫抽 10 題

- **GIVEN** 已呼叫 `retryWrong()` 開始重考輪
- **WHEN** 呼叫 `restart()`
- **THEN** `questions` 為 10 題且皆來自傳入的題庫、`phase` 為 `answering`、`wrongAnswers` 為空
- **驗收**：`nextjs-pickball/hooks/useQuiz.review.test.ts`，it 名稱「重考錯題後再試一次仍從題庫抽 10 題」

### Requirement: 結果頁的錯題回顧與看規則連結

`nextjs-pickball/components/quiz/WrongAnswerReview.tsx` SHALL 以 `wrongAnswers` 渲染錯題回顧：標題 `quiz.result.reviewHeading`，有序清單依序列出每題的題幹、`quiz.result.yourAnswerLabel` 加所選答案、`quiz.result.correctAnswerLabel` 加正確答案、`quiz.explanationLabel` 加解說；答案文字取自 `QuestionCard.tsx` 的 `getDisplayOptions`。每題附 `quiz.result.reviewRuleLink` 連結，以 `@/i18n/navigation` 的 `Link` 指向 `/#<guideAnchor>`，帶 `target="_blank"` 與 `rel="noopener noreferrer"`。沒有錯題時 SHALL NOT 渲染任何元素。

#### Scenario: 錯題回顧列出題目、你的答案、正確答案與解說

- **GIVEN** 預設語系，錯題為一題單選題（選了第 2 個選項、正解為第 1 個）與一題敘述正確的是非題（選了 `quiz.falseOption`）
- **WHEN** 渲染 `WrongAnswerReview`
- **THEN** 標題為 `zh-TW.json` 的 `quiz.result.reviewHeading`；清單恰 2 項，依序含各題題幹；第 1 項含 `yourAnswerLabel` 與第 2 個選項文字、`correctAnswerLabel` 與第 1 個選項文字、`explanationLabel` 與該題解說；第 2 項的所選答案為 `quiz.falseOption`、正確答案為 `quiz.trueOption`
- **驗收**：`nextjs-pickball/components/quiz/WrongAnswerReview.test.tsx`，it 名稱「錯題回顧列出每一題的題目、你的答案、正確答案與解說」

#### Scenario: 看規則連結指向指南首頁對應段落並另開分頁

- **GIVEN** 兩題錯題的 `guideAnchor` 依序為 `kitchen`、`serve`
- **WHEN** 渲染 `WrongAnswerReview`
- **THEN** 每一項恰有一個連結，名稱為 `quiz.result.reviewRuleLink` 去除標籤後的文字；`href` 依序為 `/#kitchen`、`/#serve`；`target` 為 `_blank`、`rel` 為 `noopener noreferrer`
- **驗收**：`nextjs-pickball/components/quiz/WrongAnswerReview.test.tsx`，it 名稱「看規則連結指向指南首頁的對應段落並另開分頁」

#### Scenario: 沒有錯題時不顯示錯題回顧

- **WHEN** 以空陣列渲染 `WrongAnswerReview`
- **THEN** 容器內沒有任何元素
- **驗收**：`nextjs-pickball/components/quiz/WrongAnswerReview.test.tsx`，it 名稱「沒有錯題時不渲染錯題回顧」

#### Scenario: 英文語系的錯題回顧

- **GIVEN** 測試語系為 `en`，錯題為英文題目的一題單選題與一題是非題
- **WHEN** 渲染 `WrongAnswerReview`
- **THEN** 標題、三個標籤、是非題答案與連結名稱皆為 `en.json` 對應的值；整個區塊的文字不命中 `CJK_PATTERN`
- **驗收**：`nextjs-pickball/components/quiz/WrongAnswerReview.test.tsx`，it 名稱「英文語系下錯題回顧的標題、標籤與連結文字為英文」

#### Scenario: E2E 從結果頁看規則後指南段落標題出現在視窗內

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/quiz`，第 1、2 題選錯誤選項、其餘選正解答完，在結果頁點第 1 題的「看規則」
- **THEN** 錯題回顧恰 2 項；該連結的 `href` 為 `/#<該題 guideAnchor>`；新分頁網址以 `/#<guideAnchor>` 結尾，該段落的 `h3` 在視窗內，且以 `document.elementFromPoint` 取標題左側中線的點落在標題內（未被 navbar 與目錄列遮住）；原分頁仍顯示錯題回顧；兩頁皆無 page error
- **驗收**：`nextjs-pickball/tests/e2e/specs/quiz-review.spec.ts`，test 名稱「結果頁列出答錯的題目，看規則另開分頁並捲到指南對應段落」（E2E 驗收，合併前 gate）

#### Scenario: E2E 英文結果頁的看規則連結導向英文指南段落

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/en/quiz`，第 1 題選錯誤選項、其餘選正解答完，在結果頁點該題的「看規則」
- **THEN** 錯題回顧標題為 `en.quiz.result.reviewHeading`，結果頁移除 navbar 後的文字不命中 `CJK_PATTERN`；連結 `href` 為 `/en#<guideAnchor>` 或 `/en/#<guideAnchor>`；新分頁的網址同形、`<html lang>` 為 `en`，該段落的 `h3` 在視窗內且未被遮住
- **驗收**：`nextjs-pickball/tests/e2e/i18n/quiz-review.spec.ts`，test 名稱「英文結果頁的錯題回顧為英文且看規則連結導向英文指南段落」（E2E 驗收，合併前 gate）

### Requirement: 結果頁的只重考錯題按鈕

`ResultScreen` SHALL 接受選用的 `onRetryWrong`：有提供時，在「再試一次」與「回到指南」之間顯示按鈕 `quiz.result.retryWrong`，按下即呼叫 `onRetryWrong`；未提供時 SHALL NOT 顯示。`QuizShell` 在 `phase` 為 `finished` 時 MUST 於 `ResultScreen` 下方渲染 `WrongAnswerReview`，且只在 `wrongAnswers` 不為空時傳入 `onRetryWrong`（即 `retryWrong`）。結果頁的分數分母為本輪題數（`questions.length`）。全部答對時結果頁 MUST 與變更前相同。

#### Scenario: 只重考錯題按鈕只在提供重考動作時出現

- **GIVEN** 預設語系
- **WHEN** 先不帶 `onRetryWrong` 渲染 `ResultScreen`；再帶替身渲染並按下 `quiz.result.retryWrong` 按鈕
- **THEN** 前者恰有 1 個按鈕（`quiz.result.retry`）；後者恰有 2 個按鈕，依序為 `quiz.result.retry`、`quiz.result.retryWrong`，按下後替身被呼叫 1 次；兩者都有 `quiz.result.backToGuide` 連結
- **驗收**：`nextjs-pickball/components/quiz/ResultScreen.retry-wrong.test.tsx`，it 名稱「提供重考動作時顯示只重考錯題按鈕，按下即呼叫；未提供時不顯示」

#### Scenario: 英文語系的只重考錯題按鈕

- **GIVEN** 測試語系為 `en`
- **WHEN** 帶 `onRetryWrong` 渲染 `ResultScreen`
- **THEN** 該按鈕名稱為 `en.quiz.result.retryWrong`；畫面文字不命中 `CJK_PATTERN`
- **驗收**：`nextjs-pickball/components/quiz/ResultScreen.retry-wrong.test.tsx`，it 名稱「英文語系下只重考錯題按鈕為英文」

#### Scenario: 測驗頁答錯後可只重考錯題

- **GIVEN** 檔內 12 題測試題庫
- **WHEN** 渲染 `QuizShell`，前 2 題選錯誤選項、其餘選正解答完；按「只重考錯題」後依序答對出現的題目
- **THEN** 結果頁出現錯題回顧 2 項（題幹依序為那 2 題）與「只重考錯題」按鈕；重考輪依序出現那 2 題；答完後分數分母為 2（顯示「/ 2」），且沒有錯題回顧與「只重考錯題」按鈕
- **驗收**：`nextjs-pickball/components/quiz/QuizShell.review.test.tsx`，it 名稱「答錯後結果頁列出錯題，只重考錯題只作答這些題目」

#### Scenario: 全部答對時結果頁不顯示錯題回顧與只重考錯題

- **GIVEN** 檔內 12 題測試題庫
- **WHEN** 渲染 `QuizShell`，10 題皆選正解答完
- **THEN** 結果頁有「/ 10」、`quiz.result.retry` 按鈕與 `quiz.result.backToGuide` 連結；沒有 `quiz.result.reviewHeading` 標題，也沒有 `quiz.result.retryWrong` 按鈕
- **驗收**：`nextjs-pickball/components/quiz/QuizShell.review.test.tsx`，it 名稱「全部答對時結果頁不顯示錯題回顧與只重考錯題按鈕」

#### Scenario: E2E 只重考錯題直到全部答對

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/quiz`，第 1、2 題選錯誤選項、其餘選正解答完；按「只重考錯題」，第 1 題再選錯、第 2 題選正解；再按「只重考錯題」並選正解；最後按「再試一次」
- **THEN** 第一次重考的題號為「第 1 題，共 2 題」起、題幹依序為原本答錯的 2 題；該輪結束顯示「/ 2」、錯題回顧 1 項且仍有「只重考錯題」；第二次重考為「第 1 題，共 1 題」，結束顯示「/ 1」、沒有錯題回顧與「只重考錯題」；按「再試一次」後為「第 1 題，共 10 題」；全程無 hydration 錯誤、console error 與 page error（題號文字由 `zh-TW.json` 的 `quiz.progress` 以 `createTranslator` 產生）
- **驗收**：`nextjs-pickball/tests/e2e/specs/quiz-review.spec.ts`，test 名稱「只重考錯題只作答本輪答錯的題目，全部答對後不再顯示錯題回顧」（E2E 驗收，合併前 gate）

## MODIFIED Requirements

### Requirement: 測驗 UI 呈現

`/quiz` 路由 MUST 顯示進度條（目前題號 / 總題數）與當前題目。`QuestionCard` MUST 提供 `answering` 與 `revealed` 兩種視覺態：`revealed` 時正確選項以綠色標示、所選錯誤選項以紅色標示，並顯示 `explanation`。`ResultScreen` MUST 顯示最終分數、依分數區間的鼓勵文字，及「再試一次」「回到指南」兩個行動按鈕；本輪有答錯時另顯示「只重考錯題」按鈕，並在下方列出錯題回顧（見「結果頁的錯題回顧與看規則連結」「結果頁的只重考錯題按鈕」），全部答對時兩者皆不顯示。

#### Scenario: 顯示進度

- **WHEN** 使用者位於第 3 題
- **THEN** 進度條顯示 `3 / 10`

#### Scenario: 答題後顯示對錯與解說

- **WHEN** 使用者點擊任一選項
- **THEN** 該選項與正確選項以對應顏色標示；`explanation` 文字顯示於選項區下方

#### Scenario: 結果頁按鈕

- **WHEN** 完成本輪全部題目
- **THEN** 畫面顯示分數、鼓勵文字、以及「再試一次」（觸發 restart）與「回到指南」（連回 `/`）兩按鈕；本輪有答錯時另有「只重考錯題」按鈕與錯題回顧，全部答對時沒有
