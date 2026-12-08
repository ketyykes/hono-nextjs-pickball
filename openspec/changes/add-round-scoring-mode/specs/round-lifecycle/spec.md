# Specification: round-lifecycle

## ADDED Requirements

### Requirement: 計分方式為每輪設定

計分方式 SHALL 為每輪設定，同一輪所有場地共用，值域 MUST 為 `"sideOut"`（發球得分）與 `"rally"`（落地得分），於「產生本輪對戰」時決定；預設值 MUST 為 `"sideOut"`。選項清單與預設值 SHALL 由本 capability 以具名常數匯出（`ROUND_SCORING_MODE_OPTIONS`、`DEFAULT_SCORING_MODE`），SHALL NOT 由上層 UI 各自寫死。值域 MUST 與 `scoreboard` 的 `ScoringModeSchema` 一致，但兩者 SHALL NOT 共用同一個 schema 物件（理由同「目標分數為每輪設定」）。重排未完成場次與臨時換人 MUST 保留該輪的計分方式。實作位於 `packages/pickball-core/src/matchmaker/round-types.ts` 與 `round.ts`。

#### Scenario: 計分方式僅接受兩個值

- **WHEN** 回合資料的 `scoringMode` 為 `"sideOut"` 或 `"rally"`
- **THEN** 驗證通過；為 `"freeze"` 或數字時驗證失敗
- **驗收**：`nextjs-pickball/lib/matchmaker/round-types.test.ts`，it 名稱「scoringMode 僅接受 sideOut 與 rally」

#### Scenario: 選項與計分板值域一致

- **WHEN** 比對 `ROUND_SCORING_MODE_OPTIONS` 與 `ScoringModeSchema` 可接受的值
- **THEN** 兩者的集合完全相同
- **驗收**：`nextjs-pickball/lib/matchmaker/round-types.test.ts`，it 名稱「計分方式選項與 scoreboard 的 ScoringModeSchema 值域一致」

#### Scenario: 產生本輪時決定計分方式

- **WHEN** 以 `scoringMode: "rally"` 產生本輪對戰；另一次不指定
- **THEN** 前者回合的 `scoringMode` 為 `"rally"`；後者為 `"sideOut"`
- **驗收**：`nextjs-pickball/lib/matchmaker/round.test.ts`，it 名稱「產生本輪時決定計分方式，未指定時採發球得分制」

#### Scenario: 重排與換人保留計分方式

- **GIVEN** 落地得分制的回合
- **WHEN** 重排未完成場次；另對一場未完成場次臨時換人
- **THEN** 兩個結果回合的 `scoringMode` 都是 `"rally"`
- **驗收**：`nextjs-pickball/lib/matchmaker/round.test.ts`，it 名稱「重排未完成場次與臨時換人時保留計分方式」

### Requirement: 開始計分後鎖定本輪計分方式

本 capability SHALL 提供 `setScoringMode(round, scoringMode)`：該輪所有場次皆為 `pending` 時回傳更新後的新回合，否則 MUST 拒絕並回傳失敗結果（`code` 為 `"scoring-started"`、繁體中文 `message`），原回合 SHALL NOT 被修改。失敗結果 SHALL NOT 帶 `errorCode`：畫面以停用控制項與翻譯檔文案表達鎖定，不顯示這則核心訊息。UI 的鎖定判定 MUST 重用 `isTargetScoreLocked` 的結果（見「開始計分後鎖定本輪目標分數」），SHALL NOT 另立一套判定。

#### Scenario: 尚未開始計分時可更改，已開始後拒絕

- **GIVEN** 一個場次皆為 `pending` 的發球得分制回合，以及一個有場次為 `completed` 的回合
- **WHEN** 分別呼叫 `setScoringMode(round, "rally")`
- **THEN** 前者回傳的回合 `scoringMode` 為 `"rally"`、其餘欄位不變且原回合未被修改；後者 `ok` 為 `false`、`code` 為 `"scoring-started"`
- **驗收**：`nextjs-pickball/lib/matchmaker/round.test.ts`，it 名稱「所有場次皆為 pending 時可改計分方式，已有場次離開 pending 時拒絕」

#### Scenario: 失敗結果不帶錯誤碼

- **GIVEN** 有場次為 `scoring` 的回合
- **WHEN** 呼叫 `setScoringMode(round, "rally")`
- **THEN** 結果有非空的中文 `message`，且沒有 `errorCode` 與 `errorParams` 欄位
- **驗收**：`nextjs-pickball/lib/matchmaker/round.test.ts`，it 名稱「setScoringMode 的失敗結果不帶 errorCode」

### Requirement: 回合計分方式欄位的向後相容

`RoundSchema` 的 `scoringMode` MUST 帶預設值 `"sideOut"`：欄位加入前寫入 `matchmaker:round:v1`、雲端回合與 JSON 備份的資料不含此欄位，讀回時 MUST 補為發球得分制，SHALL NOT 判為損壞，也 SHALL NOT 因此變更 storage key 版本、備份版本號或新增資料庫 migration（與 `timer` 欄位相同的手法）。雲端回合的 PUT MUST 保存並回傳 `scoringMode`。

#### Scenario: 舊回合資料補為發球得分制

- **WHEN** 以 `RoundSchema` 解析一份不含 `scoringMode` 的合法回合
- **THEN** 解析成功且 `scoringMode` 為 `"sideOut"`
- **驗收**：`nextjs-pickball/lib/matchmaker/round-types.test.ts`，it 名稱「缺少 scoringMode 的回合資料補為 sideOut」

#### Scenario: 舊備份可還原

- **GIVEN** 一份回合不含 `scoringMode` 的 JSON 備份
- **WHEN** 以 `parseBackup` 解析
- **THEN** 解析成功，回合的 `scoringMode` 為 `"sideOut"`
- **驗收**：`nextjs-pickball/lib/matchmaker/backup.test.ts`，it 名稱「不含 scoringMode 的舊備份可被還原且回合為發球得分制」

#### Scenario: 雲端保存落地得分制的回合

- **GIVEN** 已登入
- **WHEN** PUT 一個 `scoringMode` 為 `"rally"` 的回合，再 GET
- **THEN** GET 回傳的回合 `scoringMode` 為 `"rally"`
- **驗收**：`hono-pickball/test/matchmaker-round.test.ts`，it 名稱「PUT 落地得分制的回合後 GET 取回 scoringMode 為 rally」

#### Scenario: 雲端接受不含計分方式的舊版請求

- **GIVEN** 已登入
- **WHEN** PUT 一個不含 `scoringMode` 的回合
- **THEN** 回應成功，回傳的回合 `scoringMode` 為 `"sideOut"`
- **驗收**：`hono-pickball/test/matchmaker-round.test.ts`，it 名稱「PUT 不含 scoringMode 的回合仍被接受並補為 sideOut」

### Requirement: 回合 store 的計分方式入口

本機與雲端回合 store（`nextjs-pickball/hooks/useRoundStore.ts`、`useRemoteRoundStore.ts`）SHALL 提供 `setScoringMode(scoringMode)`，委派核心的 `setScoringMode`：成功時套用新回合（雲端 store 並排入寫入），失敗時不套用任何變動。沒有回合時 MUST 回傳 `ok: false`、`messageKey` 為 `noActiveRound`；雲端資料尚未就緒時為 `cloudNotReady`（形態同 `setTargetScore`）。`generateRound` 的輸入 MUST 接受 `scoringMode` 並交給 `createRound`。

#### Scenario: 本機 store 更改計分方式

- **GIVEN** 本機有一個場次皆為 `pending` 的回合；另一情境為沒有回合
- **WHEN** 呼叫 `setScoringMode("rally")`
- **THEN** 前者回合的 `scoringMode` 變為 `"rally"` 並寫入 `matchmaker:round:v1`；後者結果的 `messageKey` 為 `noActiveRound` 且沒有 `message` 欄位
- **驗收**：`nextjs-pickball/hooks/useRoundStore.test.tsx`，it 名稱「setScoringMode 成功時更新回合，沒有回合時回傳 noActiveRound」

#### Scenario: 產生本輪時帶入計分方式

- **WHEN** 以含 `scoringMode: "rally"` 的輸入呼叫 `generateRound`
- **THEN** 產生的回合 `scoringMode` 為 `"rally"`
- **驗收**：`nextjs-pickball/hooks/useRoundStore.test.tsx`，it 名稱「產生本輪時帶入設定的計分方式」

#### Scenario: 雲端 store 更改計分方式

- **GIVEN** 雲端回合已同步、場次皆為 `pending`
- **WHEN** 呼叫 `setScoringMode("rally")`
- **THEN** 畫面上的回合 `scoringMode` 為 `"rally"`，且送出的回合 PUT 內容 `scoringMode` 為 `"rally"`
- **驗收**：`nextjs-pickball/hooks/useRemoteRoundStore.test.tsx`，it 名稱「雲端回合 store 的 setScoringMode 更新回合並寫入雲端」
