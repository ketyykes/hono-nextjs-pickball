# Specification: match-stage

## ADDED Requirements

### Requirement: 依目前回合判定綁定槽是否需要對齊

`nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` SHALL 匯出純函式 `alignSlotWithRound(existing, round)`：`round` 為 `null`、`existing.matchId` 為 `null` 或該場不在 `round.matches` 時回傳 `null`；否則以 `round.targetScore`、`round.scoringMode` 與該 `matchId` 呼叫 `alignSetupSlot` 並回傳其結果，SHALL NOT 另寫判定。同檔 MUST 匯出 `SlotAction`（計分板 `Action` 加上 `{ type: "ALIGN_WITH_ROUND"; round }`）與純函式 `applySlotAction(state, action)`：對齊動作在 `alignSlotWithRound` 為 `null` 時 MUST 回傳原 state 參考，否則回傳對齊結果；其餘動作交給計分板 reducer。

#### Scenario: 依目前回合對齊尚未開打的綁定槽

- **GIVEN** 槽為 `"setup"`、`matchId` 為 `"m1"`、11 分制、發球得分制、雙打、先發球方為對方；回合含 `m1`，為 15 分制、落地得分制
- **WHEN** 呼叫 `alignSlotWithRound(槽, 回合)`
- **THEN** 回傳值的 `targetScore` 為 15、`scoringMode` 為 `"rally"`、`serverNumber` 為 1、`firstServer` 為 `"them"`、`matchId` 為 `"m1"`、`status` 為 `"setup"`、比分 0-0
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「依目前回合對齊尚未開打的綁定槽」

#### Scenario: 回合缺少該場或槽不需對齊時不對齊

- **WHEN** 分別以「回合為 `null`」「槽的 `matchId` 為 `null`」「回合不含該場」「槽為 `"playing"` 且設定不同」「槽為 `"setup"` 且設定相同」呼叫 `alignSlotWithRound`
- **THEN** 五者皆回傳 `null`
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「回合為空、槽未綁定、場次不在回合中、已開打或設定相同時不對齊」

#### Scenario: 對齊動作不改變已開打的狀態

- **GIVEN** 一個 `"playing"` 且設定與回合不同的狀態、一個 `"setup"` 且需要對齊的狀態
- **WHEN** 分別以 `{ type: "ALIGN_WITH_ROUND", round }` 呼叫 `applySlotAction`，再以 `RALLY_WON` 呼叫
- **THEN** `"playing"` 的結果與輸入為同一個參考；`"setup"` 的結果等於 `alignSlotWithRound` 的回傳值；`RALLY_WON` 的結果等於計分板 reducer 對同一輸入的結果
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「對齊動作只在需要對齊時改變狀態，其餘動作交給計分板 reducer」

## MODIFIED Requirements

### Requirement: 尚未開打的計分板槽對齊該輪設定

進入計分板時，若該場已有計分板槽且 `status === "setup"`（與「開始計分後鎖定本輪目標分數」判定「尚未開始」的條件相同），而槽的 `targetScore` 或 `scoringMode` 與該輪不同，系統 MUST 在導向前把這兩項換成該輪的值並重建初始狀態（發球員編號等衍生欄位隨之重算）；先發球方、球員顯示資訊、場地編號與對戰方式 MUST 保留。兩項皆相同時 SHALL NOT 重寫；`status !== "setup"` 的槽 SHALL NOT 變更。判定與重建 MUST 由 `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 的純函式 `alignSetupSlot(existing, seed)` 提供（不需對齊時回傳 `null`），本機的 `ensureMatchSlot`、雲端入口與計分板頁（經 `alignSlotWithRound`）共用，SHALL NOT 各寫一份。計分板頁另依 `scoreboard`「綁定場次的計分板頁重讀本輪設定的時機」對齊。

#### Scenario: 未開打的槽對齊目標分數與計分方式

- **GIVEN** 某場的槽為 `"setup"`、11 分制、發球得分制、雙打；該輪已改為 15 分制、落地得分制
- **WHEN** 以該輪建立的 seed 呼叫 `ensureMatchSlot`
- **THEN** 回傳值與 `scoreboard:matches:v1` 內該場的 `targetScore` 為 15、`scoringMode` 為 `"rally"`、`serverNumber` 為 1、`isFirstServiceOfGame` 為 `false`，`status` 仍為 `"setup"`、比分 0-0
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「尚未開打的槽再次進入時對齊該輪的目標分數與計分方式」

#### Scenario: 對齊時保留先發球方與球員顯示資訊

- **GIVEN** 某場的槽為 `"setup"`、先發球方已改為對方、場地編號 3、含球員顯示資訊；該輪的目標分數已不同，seed 的球員顯示資訊為另一組內容
- **WHEN** 呼叫 `ensureMatchSlot`
- **THEN** 結果的 `firstServer` 與 `servingTeam` 皆為 `"them"`，`teamPlayers`、`courtNumber`、`mode`、`matchId` 與原槽相同，`targetScore` 為該輪的值
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「對齊時保留先發球方、球員顯示資訊與場地編號」

#### Scenario: 設定相同時不重寫

- **GIVEN** 某場的槽為 `"setup"`，目標分數與計分方式與該輪相同
- **WHEN** 呼叫 `ensureMatchSlot`
- **THEN** 回傳原槽的內容，且沒有對 `scoreboard:matches:v1` 進行寫入
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「該輪設定與槽相同時不重寫槽」

#### Scenario: 不需對齊時 alignSetupSlot 回傳 null

- **WHEN** 分別以「已開打（`"playing"`）且設定不同」「已結束（`"finished"`）且設定不同」「`"setup"` 且設定相同」的槽呼叫 `alignSetupSlot`
- **THEN** 三者皆回傳 `null`
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「alignSetupSlot 對已開打或設定相同的槽回傳 null」

#### Scenario: 進過計分板但未開打的場次改設定後再進入採用新設定

- **GIVEN** 訪客產生 11 分制、發球得分制的一輪，進入第一場的計分板後不打球，返回對戰頁
- **WHEN** 把本輪改為 15 分制、落地得分，再進入同一場的計分板
- **THEN** 設定列顯示「本輪落地 15 分制」，隊伍面板名稱行含「落地 15 分制」
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「進過計分板但未開打的場次改了本輪設定後再進入採用新設定」（E2E 驗收，合併前 gate）
