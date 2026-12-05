# Specification: quiz

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: 題庫依語系分為資料模組

測驗題庫 SHALL 每個語系一個資料模組：中文為 `nextjs-pickball/data/quiz/questions.ts` 的 `QUESTION_BANK`（內容不變，`Question`、`ShuffledQuestion` 等型別仍由此檔匯出），英文為 `nextjs-pickball/data/quiz/questions.en.ts` 的 `QUESTION_BANK_EN`。英文題庫 MUST 與中文題庫逐題結構一致：題目順序、`id`、`type` 相同，單選題的 `options` 個數與 `correctIndex` 相同，是非題的 `correct` 相同；英文的題目、選項與解說 MUST 為非空字串且不含中日韓字元。英文題庫 SHALL NOT 以值匯入中文題庫（型別只可 `import type`）。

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
- **THEN** 題號為「Question 3 of 10」；是非題兩個選項依序為「True」「False」；`revealed` 時解說區文字以「Explanation: 」開頭並接該題 `explanation`；按鈕依序為「Next question」「See results」；整張卡的文字不命中 `CJK_PATTERN`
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
- **THEN** `h1` 為 `en.quiz.heading`；每題題號為「Question N of 10」、解說標籤可見；結果頁出現「/ 10」與「Try again」；作答中與結果頁的頁面文字（移除 navbar〔`header`、`[role="banner"]`〕與 `script`、`style`、`noscript` 後的 `body`；測驗頁沒有 `main` landmark）皆不命中 `CJK_PATTERN`；「Back to the guide」的 `href` 為 `/en`；hydration 錯誤與 console error 皆為 0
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
