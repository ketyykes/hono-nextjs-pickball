# quiz Delta: adopt-2027-rulebook

## RENAMED Requirements

- FROM: `### Requirement: 測驗題庫的規則敘述與 2026 USA Pickleball 規則書一致`
- TO: `### Requirement: 測驗題庫的規則敘述與 USA Pickleball 規則書一致`

## MODIFIED Requirements

### Requirement: 題庫依語系分為資料模組

測驗題庫 SHALL 每個語系一個資料模組：中文為 `nextjs-pickball/data/quiz/questions.ts` 的 `QUESTION_BANK`（內容除「測驗題庫的規則敘述與 USA Pickleball 規則書一致」列出的勘誤，與「情境判斷題的答案與規則書一致」列出的新增題目外不變，`Question`、`ShuffledQuestion` 等型別仍由此檔匯出），英文為 `nextjs-pickball/data/quiz/questions.en.ts` 的 `QUESTION_BANK_EN`。英文題庫 MUST 與中文題庫逐題結構一致：題目順序、`id`、`type` 相同，單選題的 `options` 個數與 `correctIndex` 相同，是非題的 `correct` 相同；英文的題目、選項與解說 MUST 為非空字串且不含中日韓字元。英文題庫 SHALL NOT 以值匯入中文題庫（型別只可 `import type`）。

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

### Requirement: 測驗題庫的規則敘述與 USA Pickleball 規則書一致

中英兩語系題庫（`nextjs-pickball/data/quiz/questions{,.en}.ts`）下列題目的題目、選項與解說 SHALL 與 2027 年版 USA Pickleball Official Rulebook 一致、兩語系同步，且 SHALL NOT 再出現已勘誤的舊說法。適用的題目與正確說法由以下 Scenario 逐題列出：`court-04`、`serve-01`、`serve-02`、`serve-05`、`score-01`、`score-03`、`score-04`、`foul-04`。勘誤 SHALL NOT 改變任何題目的 `id`、題型、選項個數、`correctIndex` 與 `correct`。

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
- **THEN** `score-01` 的解說寫明接球方贏得 rally 不得分，並區分單打、雙打第一發球員與第二發球員，不再出現「只會獲得發球權」與 `at most, it earns the serve`；`score-03` 的中文解說以「發球方分數–接球方分數」稱呼、不含「我方」「對方」；`score-01` 與 `score-04` 皆以「第二發球員（2 號）輸球」為換邊條件；`score-04` 的解說寫明每次換邊後由依比分應站在右側的球員擔任 1 號、開局報 0-0-2，不再出現「每隊各有 1 號和 2 號發球員」與 `Each team has a server 1 and a server 2`、`also loses`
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
