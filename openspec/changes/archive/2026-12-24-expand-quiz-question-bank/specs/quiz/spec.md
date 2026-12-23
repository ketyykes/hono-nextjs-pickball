# quiz Delta: expand-quiz-question-bank

## MODIFIED Requirements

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

### Requirement: `/quiz` 之 metadata

系統 SHALL 為 `nextjs-pickball/app/[locale]/quiz/page.tsx` 以依語系的 `generateMetadata` 提供獨立 metadata（經 `nextjs-pickball/i18n/page-metadata.ts` 取翻譯檔 `quiz.metaTitle`、`quiz.metaDescription`；英文值見 `i18n`「各頁 metadata 依語系產生」）。中文 title 為「規則隨堂測驗 | 匹克球指南」、description 為「從題庫中隨機抽 10 題，測驗你對匹克球規則的掌握程度」。

`/quiz` 為公開內容頁，SHALL 對搜尋引擎開放索引，SHALL NOT 設定 `robots.index: false` —— noindex 只適用於 `/health` 這類內部診斷路由（見 `api-connectivity` capability）。

#### Scenario: `/quiz` 匯出 metadata 且開放索引

- **WHEN** 以 `params` 為 `{ locale: "zh-TW" }` 呼叫 `nextjs-pickball/app/[locale]/quiz/page.tsx` 匯出的 `generateMetadata`
- **THEN** 回傳值的 title 與 description 如上；回傳值不含 `robots` key（layout 兩語系皆不設定 robots，見 `i18n`「兩個語系的公開頁開放搜尋索引並宣告語系對應」）
- **驗收**：`nextjs-pickball/app/[locale]/metadata.test.ts`，it 名稱「各頁 generateMetadata 在中文語系回傳原有的標題與描述」與「公開內容頁的 generateMetadata 不設定 robots」

## ADDED Requirements

### Requirement: 情境判斷題的答案與規則書一致

中英題庫 SHALL 包含下列 15 題情境判斷題，正解 MUST 同時符合 2026 與 2027 年版 USA Pickleball 規則書，兩語系同步；中文題庫 MUST 以註解記下每題依據的 2027 年版條號：廚房 `kitchen-01`～`kitchen-04`、發球與站位 `serve-06`～`serve-09`、界內外 `line-01`～`line-03`、來回中 `play-01`～`play-04`。

#### Scenario: 情境判斷題的正解與規則

- **WHEN** 讀取兩語系題庫的上述 15 題
- **THEN** 是非題只有 `kitchen-03`（球拍伸到廚房上方截擊且沒有碰到廚房）為 `true`，`kitchen-01`、`serve-08`、`line-01`、`line-03`、`play-01`、`play-02` 皆為 `false`；單選題的正解為：`kitchen-02` 雙腳都踩到廚房外的地面、`kitchen-04` 你犯規、`serve-06` 把球用力往地上丟、`serve-07` 左側、`serve-09` 你們這一隊犯規、`line-02` 界內、`play-03` 你犯規、`play-04` 你贏了這一球，英文為對應的說法
- **驗收**：`nextjs-pickball/data/quiz/questions.rules.test.ts`，it 名稱「情境判斷題的正解與兩版規則書一致」
