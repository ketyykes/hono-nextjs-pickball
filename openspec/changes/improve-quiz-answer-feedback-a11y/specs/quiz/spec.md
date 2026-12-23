# Specification: quiz

## ADDED Requirements

### Requirement: 作答回饋不只靠顏色並主動告知

揭曉後 `QuestionCard` SHALL 在正確選項內、選項文字之後顯示 `quiz.correctAnswerBadge` 與勾號圖示，在所選的錯誤選項內顯示 `quiz.yourAnswerBadge` 與叉號圖示；答對時 SHALL 只標示正確選項。圖示 MUST 對輔助技術隱藏。解說區 SHALL 位於 `role="status"` 的容器內，該容器 MUST 在揭曉前就存在且內容為空，揭曉後先寫作答結果（`quiz.correctFeedback` 或 `quiz.incorrectFeedback`）再接解說。揭曉前選項的文字與外觀 SHALL NOT 改變。

#### Scenario: 答錯時標示正確答案與你的答案

- **GIVEN** 四個選項的單選題，正解索引為 2
- **WHEN** 以 `phase` 為 `revealed`、`selectedOption` 為 0 渲染 `QuestionCard`
- **THEN** 四顆選項按鈕的文字依序為「選項文字 你的答案」「選項文字」「選項文字 正確答案」「選項文字」（標示與選項文字以一個空白隔開）；第 1、3 顆各有一個 `aria-hidden="true"` 的 `svg`（叉號、勾號），其餘沒有
- **驗收**：`nextjs-pickball/components/quiz/QuestionCard.feedback.test.tsx`，it 名稱「答錯時正確選項標示正確答案，所選選項標示你的答案」

#### Scenario: 答對時只標示正確答案

- **GIVEN** 同一題
- **WHEN** 以 `phase` 為 `revealed`、`selectedOption` 為 2 渲染
- **THEN** 只有第 3 顆選項帶「正確答案」，整張卡沒有「你的答案」
- **驗收**：`nextjs-pickball/components/quiz/QuestionCard.feedback.test.tsx`，it 名稱「答對時只有正確選項帶標示」

#### Scenario: 狀態區先寫作答結果再接解說

- **GIVEN** 同一題先以 `answering` 渲染
- **WHEN** 以同一個元件實例改為 `revealed`，`selectedOption` 為 2；另一次為 0
- **THEN** `answering` 時 `role="status"` 的容器存在且文字為空、四顆選項的文字恰為選項文字；`revealed` 後同一個容器元素的文字依序為「答對了」（另一次為「答錯了」）與「解說：」加該題 `explanation`
- **驗收**：`nextjs-pickball/components/quiz/QuestionCard.feedback.test.tsx`，it 名稱「揭曉前狀態區為空，揭曉後先寫作答結果再接解說」

#### Scenario: 英文語系的標示與作答結果

- **GIVEN** 測試語系為 `en`，題目為英文
- **WHEN** 以 `revealed` 且答錯渲染，再以答對渲染
- **THEN** 標示為 `en.quiz` 的 `correctAnswerBadge`、`yourAnswerBadge`，狀態區開頭依序為 `incorrectFeedback`、`correctFeedback`；整張卡的文字不命中 `CJK_PATTERN`
- **驗收**：`nextjs-pickball/components/quiz/QuestionCard.feedback.test.tsx`，it 名稱「英文語系下選項標示與作答結果為英文」

### Requirement: 作答與換題保住鍵盤焦點

已揭曉的選項 MUST 以 `aria-disabled="true"` 表示停用，SHALL NOT 使用 `disabled` 屬性，使按下的選項保留焦點；再次啟動選項 SHALL NOT 改變作答結果。題目改變時（「下一題」「再試一次」「只重考錯題」）焦點 MUST 移到題目標題；進入結果頁時 MUST 移到分數區，分數區為 `role="group"`，名稱取 `quiz.result.scoreSummary`（參數 `correct`、`total`）。兩個目標皆為 `tabindex="-1"`，取得焦點時 SHALL NOT 被固定導覽列遮住。首次載入 SHALL NOT 移動焦點。

#### Scenario: 揭曉後的選項以 aria-disabled 停用

- **WHEN** 先以 `answering`、再以 `revealed` 渲染 `QuestionCard`
- **THEN** `answering` 時每顆選項的 `aria-disabled` 都不是 `"true"`；`revealed` 時每顆都是 `"true"`；兩種狀態都沒有 `disabled` 屬性
- **驗收**：`nextjs-pickball/components/quiz/QuestionCard.feedback.test.tsx`，it 名稱「揭曉後選項以 aria-disabled 停用而不使用 disabled」

#### Scenario: 揭曉後再點其他選項不改變作答結果

- **GIVEN** 測驗頁第一題已選錯
- **WHEN** 點擊正確選項
- **THEN** 「你的答案」仍在原本所選的選項上，狀態區仍以「答錯了」開頭
- **驗收**：`nextjs-pickball/components/quiz/QuizShell.focus.test.tsx`，it 名稱「揭曉後再點其他選項不改變作答結果」

#### Scenario: 首次載入不移動焦點

- **WHEN** 以 React 的 `StrictMode` 包住 `QuizShell` 渲染（effect 會重跑一次，與開發模式相同）
- **THEN** `document.activeElement` 不在渲染出的測驗內容內
- **驗收**：`nextjs-pickball/components/quiz/QuizShell.focus.test.tsx`，it 名稱「首次載入時不移動焦點」

#### Scenario: 下一題後焦點移到新題目標題

- **WHEN** 作答第一題後按「下一題」
- **THEN** `document.activeElement` 為新題目的 level 2 標題，其 `tabindex` 為 `-1`、文字與第一題不同
- **驗收**：`nextjs-pickball/components/quiz/QuizShell.focus.test.tsx`，it 名稱「按下一題後焦點移到新題目標題」

#### Scenario: 看結果後焦點移到分數區

- **WHEN** 前 2 題答錯、其餘 8 題答對後按「看結果」
- **THEN** `document.activeElement` 為 `role="group"`、`tabindex` 為 `-1` 的分數區，可及名稱為「答對 8 題，共 10 題」
- **驗收**：`nextjs-pickball/components/quiz/QuizShell.focus.test.tsx`，it 名稱「看結果後焦點移到分數區」

#### Scenario: 重新開始後焦點移到第一題標題

- **GIVEN** 結果頁有答錯的題目
- **WHEN** 按「只重考錯題」；答完回到結果頁後再按「再試一次」
- **THEN** 兩次按下後 `document.activeElement` 皆為第一題的 level 2 標題
- **驗收**：`nextjs-pickball/components/quiz/QuizShell.focus.test.tsx`，it 名稱「按只重考錯題或再試一次後焦點移到第一題標題」

#### Scenario: E2E 以鍵盤完成一輪測驗

- **GIVEN** 視窗 375 × 480
- **WHEN** 開啟 `/quiz`，以 Enter 鍵選答、按「下一題」與「看結果」，再以 Enter 鍵按「再試一次」
- **THEN** 選答後焦點仍在所選選項；每次換題後焦點在題目標題，進入結果頁後焦點在分數區，重新開始後焦點在第一題標題；取得焦點的題目標題、其上方的題號與分數區都在視窗內且未被導覽列遮住；hydration、console 與 page error 皆為 0
- **驗收**：`nextjs-pickball/tests/e2e/specs/quiz-feedback.spec.ts`，test 名稱「以鍵盤完成一輪測驗時焦點不遺失也不被導覽列遮住」（E2E 驗收，合併前 gate）

### Requirement: 測驗進度條與主要內容區域的語意

作答中的進度條 SHALL 為 `role="progressbar"`，名稱取 `quiz.progressBarLabel`，`aria-valuemin` 為 0、`aria-valuemax` 為本輪題數、`aria-valuenow` 為已作答題數，且與長條寬度依同一個數值計算。`nextjs-pickball/app/[locale]/quiz/page.tsx` SHALL 以恰一個 `main` 包住頁首與測驗內容。

#### Scenario: 進度條提供已作答題數

- **WHEN** 渲染 `QuizShell`，作答第一題，再按「下一題」
- **THEN** 名稱為「測驗進度」的 `progressbar` 的 `aria-valuemin` 為 `0`、`aria-valuemax` 為 `10`，`aria-valuenow` 依序為 `0`、`1`、`1`，內層長條的 inline `width` 依序為 `0%`、`10%`、`10%`
- **驗收**：`nextjs-pickball/components/quiz/QuizShell.progress.test.tsx`，it 名稱「進度條提供名稱與已作答題數」

#### Scenario: 英文語系的進度條名稱

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染 `QuizShell`
- **THEN** `progressbar` 的名稱為「Quiz progress」
- **驗收**：`nextjs-pickball/components/quiz/QuizShell.progress.test.tsx`，it 名稱「英文語系下進度條名稱為英文」

#### Scenario: 測驗頁有主要內容區域

- **WHEN** 以 `zh-TW` 渲染 `QuizPage`
- **THEN** 恰有一個 `main`，內含 level 1 標題「規則隨堂測驗」
- **驗收**：`nextjs-pickball/app/[locale]/quiz/page.test.tsx`，it 名稱「測驗頁以 main 包住頁首與測驗內容」

## MODIFIED Requirements

### Requirement: 測驗 UI 呈現

`/quiz` 路由 MUST 顯示進度條、題號（目前題號與本輪總題數）與當前題目。`QuestionCard` MUST 提供 `answering` 與 `revealed` 兩種視覺態：`revealed` 時正確選項以綠色標示、所選錯誤選項以紅色標示，兩者另有文字標示（見「作答回饋不只靠顏色並主動告知」），並顯示作答結果與 `explanation`。`ResultScreen` MUST 顯示最終分數、依分數區間的鼓勵文字，及「再試一次」「回到指南」兩個行動按鈕；本輪有答錯時另顯示「只重考錯題」按鈕，並在下方列出錯題回顧（見「結果頁的錯題回顧與看規則連結」「結果頁的只重考錯題按鈕」），全部答對時兩者皆不顯示。

#### Scenario: 顯示進度

- **WHEN** 使用者位於第 3 題
- **THEN** 題號顯示「第 3 題，共 10 題」（英文「Question 3 of 10」），進度條長度對應已作答題數
- **驗收**：`nextjs-pickball/components/quiz/QuestionCard.locale.test.tsx`，it 名稱「中文語系下題號、是非選項、解說標籤與按鈕文字不變」與「英文語系下題號、是非選項、解說標籤與按鈕為英文」；長條寬度見 `nextjs-pickball/components/quiz/QuizShell.progress.test.tsx`，it 名稱「進度條提供名稱與已作答題數」

#### Scenario: 答題後顯示對錯與解說

- **WHEN** 使用者點擊任一選項
- **THEN** 該選項與正確選項以對應顏色與文字標示；作答結果與 `explanation` 文字依序顯示於選項區下方
- **驗收**：`nextjs-pickball/components/quiz/QuestionCard.feedback.test.tsx`，it 名稱「答錯時正確選項標示正確答案，所選選項標示你的答案」與「揭曉前狀態區為空，揭曉後先寫作答結果再接解說」

#### Scenario: 結果頁按鈕

- **WHEN** 完成本輪全部題目
- **THEN** 畫面顯示分數、鼓勵文字、以及「再試一次」（觸發 restart）與「回到指南」（連回 `/`）兩按鈕；本輪有答錯時另有「只重考錯題」按鈕與錯題回顧，全部答對時沒有
- **驗收**：按鈕與錯題回顧見 `nextjs-pickball/components/quiz/ResultScreen.retry-wrong.test.tsx`，it 名稱「提供重考動作時顯示只重考錯題按鈕，按下即呼叫；未提供時不顯示」，以及 `nextjs-pickball/components/quiz/QuizShell.review.test.tsx`，it 名稱「答錯後結果頁列出錯題，只重考錯題只作答這些題目」與「全部答對時結果頁不顯示錯題回顧與只重考錯題按鈕」；鼓勵文字見 `nextjs-pickball/components/quiz/ResultScreen.test.tsx`，it 名稱「三個分數區間的鼓勵文字各搭配對應的 lucide 圖示」；「再試一次」重新開始與「回到指南」的 `href` 為 `/` 見 `nextjs-pickball/tests/e2e/specs/quiz-feedback.spec.ts`，test 名稱「以鍵盤完成一輪測驗時焦點不遺失也不被導覽列遮住」（E2E 驗收，合併前 gate）

### Requirement: 測驗介面依語系呈現

測驗頁的頁首、題號、是非選項、解說標籤、按鈕與結果頁文案 SHALL 取自翻譯檔 `quiz` namespace（`page.tsx` 用 `getTranslations`，`QuestionCard`、`ResultScreen` 用 `useTranslations`），中文值 MUST 與變更前的字面量逐字相同。題號以 ICU 參數 `current`、`total` 組句；結果頁的答對題數標籤以 ICU `plural`（參數 `count`）依答對數選詞形，SHALL NOT 以字串相加拼句。英文語系下「回到指南」MUST 導向 `/en`；英文介面在手機寬度 SHALL NOT 出現水平捲動。

#### Scenario: 英文語系的題目卡

- **GIVEN** 測試語系為 `en`，題目為英文題庫的一題是非題與一題單選題
- **WHEN** 以 `questionNumber` 3、`total` 10 渲染 `QuestionCard`，先 `answering` 再 `revealed`（`isLastQuestion` 各為 false 與 true）
- **THEN** 題號為「Question 3 of 10」；是非題兩個選項依序為「True」「False」；`revealed` 時解說段落（位於作答結果之後）的文字以「Explanation: 」開頭並接該題 `explanation`；按鈕依序為「Next question」「See results」；整張卡的文字不命中 `CJK_PATTERN`
- **驗收**：`nextjs-pickball/components/quiz/QuestionCard.locale.test.tsx`，it 名稱「英文語系下題號、是非選項、解說標籤與按鈕為英文」

#### Scenario: 中文語系的題目卡不變

- **GIVEN** 預設語系，題目為中文題庫的一題是非題
- **WHEN** 以同樣條件渲染 `QuestionCard`
- **THEN** 題號為「第 3 題，共 10 題」；選項為「正確」「錯誤」；解說標籤為「解說：」；按鈕為「下一題」「看結果」
- **驗收**：`nextjs-pickball/components/quiz/QuestionCard.locale.test.tsx`，it 名稱「中文語系下題號、是非選項、解說標籤與按鈕文字不變」

#### Scenario: 英文語系的結果頁與單複數

- **GIVEN** 測試語系為 `en`
- **WHEN** 以 `correctCount` 9、6、1（`total` 10）各渲染一次 `ResultScreen`
- **THEN** 鼓勵文字依序等於 `en.quiz.result` 的 `encouragementHigh`、`encouragementMedium`、`encouragementLow`；答對題數標籤在 9、6 時為「correct answers」、1 時為「correct answer」；按鈕為「Try again」、連結為「Back to the guide」；畫面文字不命中 `CJK_PATTERN`
- **驗收**：`nextjs-pickball/components/quiz/ResultScreen.locale.test.tsx`，it 名稱「英文語系下結果頁的鼓勵文字、按鈕與答對題數標籤為英文且單複數正確」

#### Scenario: 中文結果頁不變

- **GIVEN** 預設語系
- **WHEN** 以 `correctCount` 9、6、1 各渲染 `ResultScreen`
- **THEN** 答對題數標籤皆為「答對題數」；鼓勵文字與圖示照舊
- **驗收**：`nextjs-pickball/components/quiz/ResultScreen.locale.test.tsx`，it 名稱「中文語系下答對題數標籤不隨答對數改變」；既有 `nextjs-pickball/components/quiz/ResultScreen.test.tsx` 不改檔

#### Scenario: 英文測驗完整流程

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/en/quiz`，每題點第一個選項並按下一步，答完 10 題
- **THEN** `h1` 為 `en.quiz.heading`；每題題號為「Question N of 10」、解說標籤可見；結果頁出現「/ 10」與「Try again」；作答中與結果頁的頁面文字（移除 navbar〔`header`、`[role="banner"]`〕與 `script`、`style`、`noscript` 後的 `body`）皆不命中 `CJK_PATTERN`；「Back to the guide」的 `href` 為 `/en`；hydration 錯誤與 console error 皆為 0
- **驗收**：`nextjs-pickball/tests/e2e/i18n/quiz.spec.ts`，test 名稱「英文測驗頁完整作答流程皆為英文且回到指南導向 /en」（E2E 驗收，合併前 gate）

#### Scenario: 手機寬度不溢出

- **GIVEN** 視窗 375 × 667
- **WHEN** 開啟 `/en/quiz`，作答第一題後，再答完全部題目進入結果頁
- **THEN** 作答中與結果頁的 `document.documentElement.scrollWidth` 皆不大於 `clientWidth`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/quiz.spec.ts`，test 名稱「英文測驗頁在手機寬度不出現水平捲動」（E2E 驗收，合併前 gate）
