## Purpose

定義 `/quiz` 匹克球規則測驗功能的規格，涵蓋題庫資料結構、抽題與洗牌邏輯、`useQuiz` 作答狀態機、計分與重玩流程、測驗 UI 呈現，以及避免 hydration mismatch 的 client-only 渲染策略。

## Requirements

### Requirement: 題庫資料結構

系統 SHALL 提供位於 `nextjs-pickball/data/quiz/questions.ts` 的 readonly 題庫，以 named export `QUESTION_BANK` 匯出，包含至少 40 題、混合 `multiple-choice` 與 `true-false` 兩種題型。每題 MUST 具備唯一 `id`、非空 `text`（題目文字）、非空 `explanation`（解說），並依題型提供 `options`+`correctIndex`（單選）或 `correct`（是非）。是非題中答案為「正確」的題目 SHALL 佔四成到六成。

題庫的不變量 MUST 有直接的自動化驗收，SHALL NOT 只倚賴 `useQuiz` 抽題測試的間接觸及 —— 後者驗的是抽出的 10 題，不等於題庫本身的完整性。

#### Scenario: 題庫提供足夠題目且 id 唯一

- **WHEN** 讀取 `QUESTION_BANK` 常數
- **THEN** 長度至少 40；所有 `id` 全域唯一
- **驗收**：`nextjs-pickball/data/quiz/questions.test.ts`，it 名稱「題庫至少提供 40 題」與「所有題目 id 全域唯一」

#### Scenario: 單選題選項與正解索引合法

- **WHEN** 走訪 `QUESTION_BANK` 中所有 `type === 'multiple-choice'` 的題目
- **THEN** 每題 `options.length >= 2`，且 `0 <= correctIndex < options.length`
- **驗收**：`nextjs-pickball/data/quiz/questions.test.ts`，it 名稱「multiple-choice 題目的 options 至少 2 個且 correctIndex 落在範圍內」

#### Scenario: 兩種題型皆存在且欄位完整

- **WHEN** 走訪 `QUESTION_BANK`
- **THEN** 同時存在 `multiple-choice` 與 `true-false` 兩種題型；`true-false` 題的 `correct` 為 boolean；每題 `text` 與 `explanation` 皆非空字串
- **驗收**：`nextjs-pickball/data/quiz/questions.test.ts`，it 名稱「題庫同時包含 multiple-choice 與 true-false 兩種題型」、「true-false 題目的 correct 為 boolean」、「每題都有非空的 text 與 explanation」

#### Scenario: serve-04 採用 2021 後新規

- **WHEN** 讀取 id 為 `serve-04` 的題目
- **THEN** 題目／解說反映「Let serve 已廢除」之最新規則，不得回退為舊規
- **驗收**：`nextjs-pickball/data/quiz/questions.test.ts`，it 名稱「serve-04 反映 2021 年後廢除 Let serve 的新規」

#### Scenario: 是非題的答案不偏向一邊

- **WHEN** 統計 `QUESTION_BANK` 所有是非題的 `correct`
- **THEN** 值為 `true` 的題數佔是非題總數的 40%～60%
- **驗收**：`nextjs-pickball/data/quiz/questions.test.ts`，it 名稱「是非題答案為正確的佔四成到六成」

### Requirement: 抽題與洗牌

`useQuiz(bank)` hook MUST 於初始化時從呼叫端傳入的題庫 `bank`（`readonly Question[]`，由測驗頁依語系選定，見「題庫依語系由伺服器端選定並傳入」）隨機抽 10 題，`restart()` MUST 從同一份 `bank` 重新抽題；`useQuiz` SHALL NOT 自行匯入任何題庫模組。單選題的 `options` MUST 經洗牌後輸出，並提供洗牌後的 `shuffledCorrectIndex`。

是非題的 `ShuffledQuestion` MUST NOT 攜帶 `options` 欄位；其 `shuffledCorrectIndex` 為 `correct ? 0 : 1`。顯示用的兩個固定選項由 `nextjs-pickball/components/quiz/QuestionCard.tsx` 的 `getDisplayOptions` 於渲染時提供，SHALL NOT 由 hook 產生 —— 那是呈現層的文案，不是題目資料。

#### Scenario: 初始化抽出 10 題且不重複

- **WHEN** 以中文題庫呼叫 `useQuiz(QUESTION_BANK)`
- **THEN** `questions.length === 10`、無重複 id、且每題皆來自 `QUESTION_BANK`
- **驗收**：`nextjs-pickball/hooks/useQuiz.test.ts`，it 名稱「初始化時從題庫隨機抽出 10 題」、「初始化時不重複抽題」、「初始化時所有題目都來自題庫」

#### Scenario: 單選題選項已洗牌且 shuffledCorrectIndex 正確

- **WHEN** 渲染當前單選題
- **THEN** `questions[i].options` 順序與原題庫不必相同；`options[shuffledCorrectIndex]` 等於原題正解選項的文字
- **驗收**：`nextjs-pickball/hooks/useQuiz.test.ts`，it 名稱「洗牌後 options[shuffledCorrectIndex] 等於原題正解選項」

#### Scenario: 是非題正解索引依 correct 決定且不帶 options

- **WHEN** 抽出的題目為 `true-false`
- **THEN** 該題物件不含 `options` 欄位；`correct === true` 時 `shuffledCorrectIndex === 0`、`correct === false` 時為 `1`
- **驗收**：`nextjs-pickball/hooks/useQuiz.test.ts`，it 名稱「true-false 題的 shuffledCorrectIndex 依 correct 決定」

#### Scenario: 自傳入的題庫抽題，重新開始時沿用同一份題庫

- **GIVEN** 一份 12 題、`id` 皆不在中文題庫內的測試題庫
- **WHEN** 以它呼叫 `useQuiz(bank)`，作答一題後呼叫 `restart()`
- **THEN** 初始化與 `restart()` 後的 10 題 `id` 皆屬於該測試題庫
- **驗收**：`nextjs-pickball/hooks/useQuiz.bank.test.ts`，it 名稱「以傳入的題庫抽題」與「restart 後仍從同一份題庫重新抽題」

### Requirement: 作答狀態機

`useQuiz` MUST 維護 `phase: 'answering' | 'revealed' | 'finished'` 狀態：

- 初始與每題重置為 `answering`
- 呼叫 `selectOption(index)` 後轉為 `revealed` 並鎖定 `selectedOption`
- 在 `revealed` 呼叫 `nextQuestion()`：若仍有下一題則回到 `answering`，否則進入 `finished`
- 重複呼叫 `selectOption` 或在錯誤 phase 呼叫 `nextQuestion` MUST 為 no-op（guard）

對外回傳的欄位名為 `selectedOption: number | null` 與 `answers: boolean[]`；**不存在 `selectedIndex`，也不存在 `score`**。

#### Scenario: 選擇選項進入 revealed

- **WHEN** `phase === 'answering'` 時呼叫 `selectOption(2)`
- **THEN** `phase` 變為 `'revealed'`、`selectedOption === 2`
- **驗收**：`nextjs-pickball/hooks/useQuiz.test.ts`，it 名稱「selectOption 後 phase 變為 revealed」

#### Scenario: 答題後再次點擊不可改

- **WHEN** `phase === 'revealed'` 時再呼叫 `selectOption(0)`
- **THEN** state 不變
- **驗收**：`nextjs-pickball/hooks/useQuiz.test.ts`，it 名稱「revealed phase 呼叫 selectOption 不產生副作用」

#### Scenario: 完成最後一題進入 finished

- **WHEN** 第 10 題已 `revealed` 後呼叫 `nextQuestion()`
- **THEN** `phase === 'finished'`；答對數量為 `answers` 中 `true` 的筆數
- **驗收**：`nextjs-pickball/hooks/useQuiz.test.ts`，it 名稱「最後一題 nextQuestion 後 phase 變為 finished」

### Requirement: 計分與重玩

`useQuiz` MUST 於每次 `selectOption` 時依 `shuffledCorrectIndex` 判定正誤，並 push 一筆 boolean 至 `answers`；`restart()` MUST 重新抽題與洗牌、清空 `answers`、歸零 `currentIndex`、重置 `phase`。

分數 MUST NOT 由 hook 維護，而由 UI 層自 `answers` 推導（`nextjs-pickball/components/quiz/QuizShell.tsx` 的 `answers.filter(Boolean).length`）—— 單一事實來源為 `answers`，避免兩份狀態不同步。

#### Scenario: 答對時 answers 新增 true

- **WHEN** `selectOption(shuffledCorrectIndex)`
- **THEN** `answers` 新增一筆 `true`
- **驗收**：`nextjs-pickball/hooks/useQuiz.test.ts`，it 名稱「selectOption 選擇正確答案時 answers 新增 true」

#### Scenario: 答錯時 answers 新增 false

- **WHEN** `selectOption` 傳入非 `shuffledCorrectIndex` 的索引
- **THEN** `answers` 新增一筆 `false`
- **驗收**：`nextjs-pickball/hooks/useQuiz.test.ts`，it 名稱「selectOption 選擇錯誤答案時 answers 新增 false」

#### Scenario: 分數由 UI 層自 answers 推導

- **WHEN** `QuizShell` 準備傳給 `ResultScreen` 的分數
- **THEN** 其值為 `answers.filter(Boolean).length`，`useQuiz` 本身不回傳分數欄位

#### Scenario: 重新開始

- **WHEN** 在 `finished` 階段呼叫 `restart()`
- **THEN** `phase === 'answering'`、`currentIndex === 0`、`answers` 長度為 0、`questions` 重新抽題
- **驗收**：`nextjs-pickball/hooks/useQuiz.test.ts`，it 名稱「restart 後 currentIndex 歸零、answers 清空、phase 為 answering」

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

### Requirement: Client-only 渲染避免 hydration mismatch

`/quiz` 之 QuizShell MUST 以 `dynamic(import(...), { ssr: false })` 載入，且該 `dynamic` 呼叫 MUST 位於 Client Component。E2E 測試 MUST 包含 hydration error 為 0 的斷言以防退化。

#### Scenario: 進入 /quiz 無 hydration error

- **WHEN** Playwright 開啟 `/quiz` 並監聽 console
- **THEN** 收集到的 hydration 相關錯誤陣列長度為 0（對應 `nextjs-pickball/tests/e2e/specs/quiz.spec.ts`）

### Requirement: `/quiz` 之 metadata

系統 SHALL 為 `nextjs-pickball/app/[locale]/quiz/page.tsx` 以依語系的 `generateMetadata` 提供獨立 metadata（經 `nextjs-pickball/i18n/page-metadata.ts` 取翻譯檔 `quiz.metaTitle`、`quiz.metaDescription`；英文值見 `i18n`「各頁 metadata 依語系產生」）。中文 title 為「規則隨堂測驗 | 匹克球指南」、description 為「從題庫中隨機抽 10 題，測驗你對匹克球規則的掌握程度」。

`/quiz` 為公開內容頁，SHALL 對搜尋引擎開放索引，SHALL NOT 設定 `robots.index: false` —— noindex 只適用於 `/health` 這類內部診斷路由（見 `api-connectivity` capability）。

#### Scenario: `/quiz` 匯出 metadata 且開放索引

- **WHEN** 以 `params` 為 `{ locale: "zh-TW" }` 呼叫 `nextjs-pickball/app/[locale]/quiz/page.tsx` 匯出的 `generateMetadata`
- **THEN** 回傳值的 title 與 description 如上；回傳值不含 `robots` key（layout 兩語系皆不設定 robots，見 `i18n`「兩個語系的公開頁開放搜尋索引並宣告語系對應」）
- **驗收**：`nextjs-pickball/app/[locale]/metadata.test.ts`，it 名稱「各頁 generateMetadata 在中文語系回傳原有的標題與描述」與「公開內容頁的 generateMetadata 不設定 robots」

### Requirement: 題庫依語系分為資料模組

測驗題庫 SHALL 每個語系一個資料模組：中文為 `nextjs-pickball/data/quiz/questions.ts` 的 `QUESTION_BANK`（內容除「測驗題庫的規則敘述與 2026 USA Pickleball 規則書一致」列出的勘誤，與「情境判斷題的答案與規則書一致」列出的新增題目外不變，`Question`、`ShuffledQuestion` 等型別仍由此檔匯出），英文為 `nextjs-pickball/data/quiz/questions.en.ts` 的 `QUESTION_BANK_EN`。英文題庫 MUST 與中文題庫逐題結構一致：題目順序、`id`、`type` 相同，單選題的 `options` 個數與 `correctIndex` 相同，是非題的 `correct` 相同；英文的題目、選項與解說 MUST 為非空字串且不含中日韓字元。英文題庫 SHALL NOT 以值匯入中文題庫（型別只可 `import type`）。

#### Scenario: 中英題庫逐題結構一致

- **WHEN** 逐題比對 `QUESTION_BANK` 與 `QUESTION_BANK_EN`
- **THEN** 兩者長度相同；同一索引的 `id`、`type` 相同；單選題 `options.length` 與 `correctIndex` 相同；是非題 `correct` 相同
- **驗收**：`nextjs-pickball/data/quiz/questions.en.test.ts`，it 名稱「英文題庫與中文題庫的題目 id、題型、選項數與正解逐題一致」

#### Scenario: 英文題庫文字完整且不含中日韓字元

- **WHEN** 走訪 `QUESTION_BANK_EN` 每題的 `text`、`explanation` 與單選題的每個選項
- **THEN** 每個值去除前後空白後非空，且不命中 `nextjs-pickball/tests/cjk.ts` 的 `CJK_PATTERN`；單選題的選項彼此不重複
- **驗收**：`nextjs-pickball/data/quiz/questions.en.test.ts`，it 名稱「英文題庫的題目、選項與解說皆為非空且不含中日韓字元」

#### Scenario: 英文 serve-04 反映 2021 後新規

- **WHEN** 讀取 `QUESTION_BANK_EN` 中 id 為 `serve-04` 的題目
- **THEN** 題目與解說合併後同時含 `let serve`（不分大小寫）與 `eliminated` 或 `no longer` 其中之一，不得回退為舊規
- **驗收**：`nextjs-pickball/data/quiz/questions.en.test.ts`，it 名稱「英文題庫 serve-04 同樣反映廢除 Let serve 的新規」

#### Scenario: 英文題庫只以型別匯入中文題庫

- **WHEN** 以 TypeScript 編譯器 API 解析 `nextjs-pickball/data/quiz/questions.en.ts` 的匯入、`export … from` 與動態 `import()`
- **THEN** 指向 `data/quiz/` 的宣告皆為整句 `import type`；違規者以「檔案: 宣告原文」列出並失敗
- **驗收**：`nextjs-pickball/components/quiz/question-bank-imports.test.ts`，it 名稱「英文題庫只以型別匯入中文題庫」

### Requirement: 題庫依語系由伺服器端選定並傳入

`nextjs-pickball/data/quiz/question-bank.ts` 的 `getQuestionBank(locale)` SHALL 以 `Record<Locale, readonly Question[]>` 查表回傳該語系的題庫。`nextjs-pickball/app/[locale]/quiz/page.tsx`（server component）MUST 以它取當前語系題庫，經 `QuizClient`、`QuizShell` 的 `questionBank` prop 傳給 `useQuiz`。client 端的測驗模組（`hooks/useQuiz.ts`、`components/quiz/**`、`app/[locale]/quiz/QuizClient.tsx`）SHALL NOT 以值匯入 `data/quiz/` 下的模組（只可 `import type`），使每一頁只帶當前語系的題庫。

#### Scenario: 依語系回傳題庫

- **WHEN** 以 `"zh-TW"` 與 `"en"` 呼叫 `getQuestionBank`
- **THEN** 前者回傳的就是 `QUESTION_BANK`（同一參照）、後者就是 `QUESTION_BANK_EN`
- **驗收**：`nextjs-pickball/data/quiz/question-bank.test.ts`，it 名稱「依語系回傳對應的題庫」

#### Scenario: client 端只以型別匯入題庫模組

- **WHEN** 以 TypeScript 編譯器 API 解析 `hooks/useQuiz.ts`、`components/quiz/` 下的非測試 `.ts`／`.tsx` 與 `app/[locale]/quiz/QuizClient.tsx` 的匯入、`export … from` 宣告與動態 `import()`
- **THEN** 模組路徑落在 `data/quiz/`（`@/data/quiz/…` 或相對路徑）者，每一個都是整句 `import type`（`import { type X }` 在 `verbatimModuleSyntax` 下仍輸出副作用匯入，不算合格）；違規者以「檔案: 宣告原文」列出並失敗；受檢檔案數大於 0
- **驗收**：`nextjs-pickball/components/quiz/question-bank-imports.test.ts`，it 名稱「client 端的測驗模組只以型別匯入題庫模組」

#### Scenario: 頁面 HTML 只帶當前語系題庫

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求取得 `/quiz` 與 `/en/quiz` 的 HTML，各取兩個題庫中第一個 `text` 不含 `"`、`'`、`\`、`<`、`>`、`&` 的題目作為樣本
- **THEN** `/en/quiz` 含英文樣本、不含中文樣本；`/quiz` 含中文樣本、不含英文樣本
- **驗收**：`nextjs-pickball/tests/e2e/i18n/quiz.spec.ts`，test 名稱「英文測驗頁 HTML 只帶英文題庫，中文測驗頁只帶中文題庫」（E2E 驗收，合併前 gate）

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

### Requirement: 測驗範圍的寫死漢字只剩中文題庫

`nextjs-pickball/i18n/hardcoded-han-allowlist.ts` SHALL NOT 有任何項目涵蓋 `nextjs-pickball/app/[locale]/quiz/`、`nextjs-pickball/components/quiz/` 下的檔案或 `nextjs-pickball/hooks/useQuiz.ts`，也 SHALL NOT 有 `removeIn` 為 `i18n-quiz` 的項目；`nextjs-pickball/data/quiz/` 下只有中文版資料模組 `nextjs-pickball/data/quiz/questions.ts` 以逐檔永久項目（`removeIn: null`）保留。

#### Scenario: 測驗範圍只剩中文題庫一個永久項目

- **WHEN** 讀取允許清單
- **THEN** 涵蓋 `app/[locale]/quiz/page.tsx`、`app/[locale]/quiz/QuizClient.tsx`、`components/quiz/` 下任一檔、`hooks/useQuiz.ts`、`data/quiz/questions.en.ts`、`data/quiz/question-bank.ts` 的項目數皆為 0；路徑以 `nextjs-pickball/data/quiz/` 開頭的項目恰為一項，`path` 為 `nextjs-pickball/data/quiz/questions.ts`、`removeIn` 為 `null`；整份清單沒有 `removeIn` 為 `i18n-quiz` 的項目
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-quiz.test.ts`，it 名稱「測驗範圍只剩中文題庫一個永久允許項目」；掃描面由既有 `nextjs-pickball/i18n/hardcodedHan.test.ts` 的「原始碼中寫死的漢字都在允許清單內」把關（不改檔）

### Requirement: 測驗題庫的規則敘述與 2026 USA Pickleball 規則書一致

中英兩語系題庫（`nextjs-pickball/data/quiz/questions{,.en}.ts`）下列題目的題目、選項與解說 SHALL 與 2026 USA Pickleball Official Rulebook 一致、兩語系同步，且 SHALL NOT 再出現已勘誤的舊說法：`court-04`（36 英吋於邊線處量測）、`serve-05`（發球落在 Kitchen 線為發球失誤、發球員失去發球權，雙打第一發球員失誤改由隊友發球）、`serve-01`（三項揮拍限制只適用凌空發球，不以肚臍定義腰部）、`serve-02`（只在擊球瞬間判定、至少一腳著地、踩在延長線上合法）、`score-01`（接球方贏得 rally 不得分，結果依單打與雙打發球員編號而定）、`score-03`（報分稱發球方與接球方）、`score-04`（發球員編號於每次換邊後依站位決定，開局報 0-0-2）、`foul-04`（發球員與接發球員以外的球員場內場外皆可站）。勘誤 SHALL NOT 改變任何題目的 `id`、題型、選項個數、`correctIndex` 與 `correct`。

#### Scenario: 場地題與規則書一致

- **WHEN** 讀取兩語系題庫的 `court-04`
- **THEN** 解說寫明 36 英吋是兩側邊線處的高度（中文含「兩側邊線處高度為 36 英吋」、英文含 `36 inches (91.44 cm) at the sidelines`），與指南 `guide.court.p3` 一致，不再出現「柱子」與 `at the posts`
- **驗收**：`nextjs-pickball/data/quiz/questions.rules.test.ts`，it 名稱「court-04 球網兩側高度在邊線處量測」

#### Scenario: 發球題與規則書一致

- **WHEN** 讀取兩語系題庫的 `serve-05`、`serve-01`、`serve-02`
- **THEN** `serve-05` 的正解選項為「失誤，失去發球權」與 `Fault, loss of serve`，解說區分單打、雙打第一發球員與第二發球員，中文正解選項不含「換邊」；`serve-01` 的題目限定凌空發球、解說的三項限制用詞與指南 `guide.serve.p1` 一致（拍頭最高點不得高於手腕關節最高處）並說明落地發球不受三項限制，兩語系題目與解說皆不含「肚臍」「下手式」與 `navel`、`underhand`；`serve-02` 以擊球瞬間判定、要求至少一腳著地並說明踩在延長線上不算犯規，不再出現「直到球被擊出」與 `until the ball is struck`
- **驗收**：`nextjs-pickball/data/quiz/questions.rules.test.ts`，it 名稱「serve-05 發球落在 Kitchen 線的結果為失去發球權」「serve-01 三項揮拍限制只適用凌空發球且不以肚臍定義腰部」「serve-02 發球站位只在擊球瞬間判定且延長線本身合法」

#### Scenario: 計分題與規則書一致

- **WHEN** 讀取兩語系題庫的 `score-01`、`score-03`、`score-04`
- **THEN** `score-01` 的解說區分單打、雙打第一發球員與第二發球員，不再出現「只會獲得發球權」與 `at most, it earns the serve`；`score-03` 的中文解說以「發球方分數–接球方分數」稱呼、不含「我方」「對方」；`score-01` 與 `score-04` 皆以「第二發球員（2 號）輸球」為換邊條件；`score-04` 的解說寫明每次換邊後由依比分應站在右側的球員擔任 1 號、開局報 0-0-2，不再出現「每隊各有 1 號和 2 號發球員」與 `Each team has a server 1 and a server 2`、`also loses`
- **驗收**：`nextjs-pickball/data/quiz/questions.rules.test.ts`，it 名稱「score-01 接球方贏得 rally 的結果依單打與雙打發球員而定」「score-03 報分以發球方與接球方稱呼」「score-04 發球員編號於每次換邊後依站位決定且開局報 0-0-2」

#### Scenario: 站位題與規則書一致

- **WHEN** 讀取兩語系題庫的 `foul-04`
- **THEN** 正解選項與解說皆寫明場內場外都可以站（中文含「場外」、英文含 `off the court`），不再出現「場內任何合法位置」與 `Any legal position on the court`
- **驗收**：`nextjs-pickball/data/quiz/questions.rules.test.ts`，it 名稱「foul-04 接球方隊友場內場外皆可站」

#### Scenario: 勘誤不改變題目結構與正解

- **WHEN** 讀取兩語系題庫中上述八題
- **THEN** 每題皆存在且題型不變；單選題 `court-04`、`serve-05`、`serve-01`、`score-01`、`score-04`、`foul-04` 各有 4 個選項且 `correctIndex` 為 0；是非題 `serve-02`、`score-03` 的 `correct` 為 `true`
- **驗收**：`nextjs-pickball/data/quiz/questions.rules.test.ts`，it 名稱「勘誤題目的題型、選項數與正解不變」（regression guard）；既有 `nextjs-pickball/data/quiz/questions.en.test.ts`，it 名稱「英文題庫與中文題庫的題目 id、題型、選項數與正解逐題一致」（既有，不改）

#### Scenario: 已對齊的兩跳規則題維持正確說法

- **WHEN** 讀取兩語系題庫的 `two-bounce-03`
- **THEN** 英文解說含 `the first two shots of every rally`，中文解說含「前兩拍」
- **驗收**：`nextjs-pickball/data/quiz/questions.rules.test.ts`，it 名稱「two-bounce-03 兩語系皆說明前兩拍須落地」（regression guard）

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
- **THEN** 恰為：`court-01`、`court-03`、`court-04`、`foul-01` → `court`；`court-02`、`foul-02`、`foul-05`、`kitchen-01`～`kitchen-04` → `kitchen`；`serve-01`～`serve-08`、`foul-04` → `serve`；`score-01`～`score-04` → `scoring`；`foul-03`、`two-bounce-01`～`two-bounce-03`、`serve-09`、`line-01`～`line-03`、`play-01`～`play-04` → `fouls`；`equip-01` → `materials`；`equip-03` → `specs`；`equip-02`、`equip-04` → `starter`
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

### Requirement: 結果頁的開計分板入口

測驗結果頁的按鈕區 SHALL 在「回到指南」之前提供連結「開計分板打一場」，導向目前語系的 `/scoreboard`，使用前進過場（`nav-forward`），文案取自 `quiz.result.openScoreboard`。不論得分與是否有錯題都 SHALL 顯示。既有的「再試一次」「只重考錯題」「回到指南」的文字、行為與相對順序 SHALL NOT 改變。本入口是「測驗 UI 呈現」所列行動按鈕之外的連結，該條的「兩個行動按鈕」不含本入口。

#### Scenario: 結果頁提供開計分板入口

- **WHEN** 分別以有錯題（提供重考動作）與全對（未提供）渲染結果頁
- **THEN** 兩者的連結依序為「開計分板打一場」（`href` 為 `/scoreboard`、過場類型 `nav-forward`）與「回到指南」（`href` 為 `/`）；按鈕數分別為 2 與 1，與變更前相同
- **驗收**：`nextjs-pickball/components/quiz/ResultScreen.next-step.test.tsx`，it 名稱「結果頁在回到指南之前提供開計分板入口」

#### Scenario: 英文語系的開計分板入口

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染結果頁
- **THEN** 連結文字等於 `en.json` 的 `quiz.result.openScoreboard`，且不含中日韓字元
- **驗收**：`nextjs-pickball/components/quiz/ResultScreen.next-step.test.tsx`，it 名稱「英文語系的開計分板入口為英文」

#### Scenario: E2E 結果頁的入口導向計分板

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 在 `/quiz` 答完 10 題後按「開計分板打一場」
- **THEN** 網址為 `/scoreboard`，計分板的雙方面板可見
- **驗收**：`nextjs-pickball/tests/e2e/specs/next-step.spec.ts`，test 名稱「互動體驗結尾、測驗結果頁與失效看板的入口導向對應頁面」（E2E 驗收，合併前 gate）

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

### Requirement: 測驗頁提供前往球友類型測驗的入口

`/quiz` SHALL 在標題說明之後、測驗內容之前顯示一個前往 `/quiz/type` 的連結，文字取自 `quiz.type.entryLink`，以 `@/i18n/navigation` 的 `Link` 渲染（英文語系導向 `/en/quiz/type`），位置在每日挑戰的連結之後。`/quiz` 既有的測驗內容與每日挑戰的連結 SHALL NOT 改變。

#### Scenario: 測驗頁的球友類型測驗連結

- **WHEN** 以 `zh-TW` 與 `en` 各渲染一次測驗頁
- **THEN** `main` 內恰有一個 `href` 為 `/quiz/type` 的連結（語系前綴由 `Link` 補上，單元測試替身不補），名稱為該語系的 `quiz.type.entryLink`，位置在 `/quiz/daily` 的連結之後
- **驗收**：`nextjs-pickball/app/[locale]/quiz/type-entry.test.tsx`，it 名稱「測驗頁在每日挑戰連結之後提供前往球友類型測驗的連結」

### Requirement: 測驗頁提供前往報分練習的入口

`/quiz` SHALL 在標題說明之後、測驗內容之前顯示一個前往 `/quiz/score-call` 的連結，文字取自 `quiz.scoreCall.entryLink`，以 `@/i18n/navigation` 的 `Link` 渲染，位置在球友類型測驗的連結之後。`/quiz` 既有的測驗內容與另外兩個入口 SHALL NOT 改變。

#### Scenario: 測驗頁的報分練習連結

- **WHEN** 以 `zh-TW` 與 `en` 各渲染一次測驗頁
- **THEN** `main` 內恰有一個 `href` 為 `/quiz/score-call` 的連結（語系前綴由 `Link` 補上，單元測試替身不補），名稱為該語系的 `quiz.scoreCall.entryLink`，位置在 `/quiz/type` 的連結之後、測驗內容之前
- **驗收**：`nextjs-pickball/app/[locale]/quiz/score-call-entry.test.tsx`，it 名稱「測驗頁在球友類型測驗連結之後提供前往報分練習的連結」

### Requirement: 情境判斷題的答案與規則書一致

中英題庫 SHALL 包含下列 15 題情境判斷題，正解 MUST 同時符合 2026 與 2027 年版 USA Pickleball 規則書，兩語系同步；中文題庫 MUST 以註解記下每題依據的 2027 年版條號：廚房 `kitchen-01`～`kitchen-04`、發球與站位 `serve-06`～`serve-09`、界內外 `line-01`～`line-03`、來回中 `play-01`～`play-04`。

#### Scenario: 情境判斷題的正解與規則

- **WHEN** 讀取兩語系題庫的上述 15 題
- **THEN** 是非題只有 `kitchen-03`（球拍伸到廚房上方截擊且沒有碰到廚房）為 `true`，`kitchen-01`、`serve-08`、`line-01`、`line-03`、`play-01`、`play-02` 皆為 `false`；單選題的正解為：`kitchen-02` 雙腳都踩到廚房外的地面、`kitchen-04` 你犯規、`serve-06` 把球用力往地上丟、`serve-07` 左側、`serve-09` 你們這一隊犯規、`line-02` 界內、`play-03` 你犯規、`play-04` 你贏了這一球，英文為對應的說法
- **驗收**：`nextjs-pickball/data/quiz/questions.rules.test.ts`，it 名稱「情境判斷題的正解與兩版規則書一致」
