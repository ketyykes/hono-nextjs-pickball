# Specification: quiz

## MODIFIED Requirements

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
