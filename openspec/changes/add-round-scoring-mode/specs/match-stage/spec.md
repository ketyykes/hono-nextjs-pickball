# Specification: match-stage

## ADDED Requirements

### Requirement: 計分方式選擇器

對戰頁的本輪設定 SHALL 在目標分數之後提供計分方式選擇器：`role="radiogroup"`（`aria-label`「計分方式」）內兩顆 `role="radio"`「發球得分」「落地得分」，預設選中「發球得分」。選項 MUST 取自 `round-lifecycle` 匯出的 `ROUND_SCORING_MODE_OPTIONS`，SHALL NOT 在元件內另寫字面量清單。鍵盤操作 MUST 比照「目標分數選擇器的鍵盤操作」：roving tabindex、方向鍵移動即選取並循環，索引計算重用 `nextRadioIndex`。實作位於 `nextjs-pickball/components/matchmaker/RoundControls.tsx`。

#### Scenario: 選項與預設值

- **WHEN** 尚無目前回合時檢視計分方式選擇器
- **THEN** 顯示「發球得分」「落地得分」兩個選項，`aria-checked="true"` 者為「發球得分」
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「計分方式選項為發球得分與落地得分且預設選中發球得分」

#### Scenario: 方向鍵導覽與 roving tabindex

- **GIVEN** 尚無目前回合、計分方式為發球得分
- **WHEN** 焦點在選中項時按下方向鍵右鍵，再按一次
- **THEN** 第一次選取移到「落地得分」，第二次循環回「發球得分」；群組內僅選中項的 `tabIndex` 為 0
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「計分方式 radiogroup 支援方向鍵導覽與 roving tabindex」

### Requirement: 計分方式選擇器的鎖定與變更委派

選擇器是否鎖定 MUST 重用目標分數選擇器所委派的 `isTargetScoreLocked` 的同一個結果，SHALL NOT 在元件內另判。鎖定時兩顆選項 MUST 為 `disabled`、顯示該輪的計分方式，並顯示取自翻譯檔 `matchStage.controls.scoringModeLocked` 的原因（`zh-TW` 為「本輪已開始計分，計分方式不可更改。」）。未鎖定且回合存在時，變更 MUST 委派回合 store 的 `setScoringMode`，SHALL NOT 在 UI 層改寫回合物件；尚無回合時只更新本輪設定。

#### Scenario: 本輪已開始計分時鎖定

- **GIVEN** 目前回合為落地得分制，且已有一場完成
- **WHEN** 檢視計分方式選擇器
- **THEN** 兩顆選項皆 `disabled`，`aria-checked="true"` 者為「落地得分」，畫面顯示「本輪已開始計分，計分方式不可更改。」
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「本輪已開始計分時計分方式選擇器 disabled 並顯示鎖定原因」

#### Scenario: 尚未開始計分時變更委派回合 store

- **GIVEN** 目前回合存在、場次皆為 `pending`、沒有計分板槽離開 `"setup"`
- **WHEN** 選取「落地得分」
- **THEN** `setScoringMode` 被以 `"rally"` 呼叫一次，`onSettingsChange` 未被呼叫，畫面不顯示鎖定說明
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「回合存在但尚未開始計分時變更計分方式委派 setScoringMode」

#### Scenario: 尚無回合時只更新本輪設定

- **GIVEN** 尚無目前回合
- **WHEN** 選取「落地得分」
- **THEN** `onSettingsChange` 被以 `scoringMode: "rally"` 的設定呼叫一次，`setScoringMode` 未被呼叫
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「尚無回合時變更計分方式只更新本輪設定」

#### Scenario: 開始計分後對戰頁鎖定計分方式

- **GIVEN** 本輪為落地得分制，其中一場已在計分板打了一球
- **WHEN** 回到對戰頁
- **THEN** 計分方式的兩顆選項為 `disabled`，並顯示鎖定原因
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「本輪開始計分後計分方式控制項停用並說明原因」（E2E 驗收，合併前 gate）

### Requirement: 本輪設定的計分方式跟隨目前回合

本輪設定（`nextjs-pickball/lib/matchmaker/round-settings.ts` 的 `RoundSettings`）SHALL 含 `scoringMode`，`createRoundSettings` 的預設值取自 `DEFAULT_SCORING_MODE`。`resolveRoundSettings` 在回合存在時 MUST 一律取回合的 `scoringMode`（與目標分數相同：控制項顯示與寫入的是回合的值，取回合才能保證下一輪沿用畫面上看到的值）；沒有回合時取使用者變更過的設定，未變更過則為預設值。「產生本輪對戰」MUST 把解析後的 `scoringMode` 交給回合 store。

#### Scenario: 預設為發球得分制

- **WHEN** 呼叫 `createRoundSettings()`
- **THEN** `scoringMode` 為 `"sideOut"`
- **驗收**：`nextjs-pickball/lib/matchmaker/round-settings.test.ts`，it 名稱「每輪設定預設計分方式為發球得分制」

#### Scenario: 回合存在時取回合

- **GIVEN** 變更過的設定 `scoringMode` 為 `"sideOut"`，目前回合為 `"rally"`；另一情境為沒有回合、變更過的設定為 `"rally"`
- **WHEN** 呼叫 `resolveRoundSettings`
- **THEN** 前者結果為 `"rally"`；後者結果為 `"rally"`
- **驗收**：`nextjs-pickball/lib/matchmaker/round-settings.test.ts`，it 名稱「回合存在時計分方式取回合，沒有回合時取變更過的設定」

#### Scenario: 選擇落地得分後產生的回合為落地得分制

- **GIVEN** 訪客的本機名單足夠產生一場
- **WHEN** 在對戰頁選「落地得分」後產生本輪對戰，再重新整理
- **THEN** 計分方式選擇器選中「落地得分」，`matchmaker:round:v1` 的回合 `scoringMode` 為 `"rally"`
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「產生本輪前選擇落地得分後新回合為落地得分制且重新整理後保留」（E2E 驗收，合併前 gate）

### Requirement: 計分板入口的 seed 帶入該輪計分方式

進入計分板時建立的 seed（`buildMatchSlotSeed`，見「場地區塊的計分板入口」）MUST 以該輪的 `scoringMode` 作為計分板初始狀態的 `scoringMode`，使同一輪所有場地以相同的計分方式計分。已有條目時不覆蓋的規則不變。回填比分的流程不因計分方式而異。

#### Scenario: seed 帶入計分方式

- **GIVEN** 目前回合為落地得分制、雙打
- **WHEN** 建立某場的 seed
- **THEN** seed 的 `scoringMode` 為 `"rally"`、`serverNumber` 為 1、`isFirstServiceOfGame` 為 `false`；發球得分制的回合則為 `"sideOut"`、2、`true`
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「seed 帶入該輪的計分方式」

#### Scenario: 落地得分制的回合在計分板以落地得分制計分並回填

- **GIVEN** 本輪為落地得分制、11 分制
- **WHEN** 進入某場的計分板（預設我方先發），按對方的「贏這球+」11 次，再返回對戰頁
- **THEN** 計分板在第 11 次後以 0：11 結束（發球得分制下第一球只會換發，11 次後是 0：10 且未結束），對戰頁該場顯示為已完成且比分為 0：11
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「落地得分制的回合進入計分板後以落地得分制計分並回填比分」（E2E 驗收，合併前 gate）

### Requirement: 計分方式選擇器依語系呈現

英文語系下計分方式選擇器的名稱 SHALL 為「Scoring」、選項為「Side-out」「Rally」，鎖定原因為 `en.json` 的 `matchStage.controls.scoringModeLocked`。新增文案 MUST 以相同 key 同時存在於兩個翻譯檔，元件 SHALL NOT 寫死中文或英文；加入選擇器後「英文對戰頁在手機寬度不溢出」MUST 仍成立。

#### Scenario: 英文選擇器與鎖定原因

- **GIVEN** 英文語系、目前回合已開始計分
- **WHEN** 渲染本輪設定
- **THEN** 有名稱為「Scoring」的 radiogroup，選項為「Side-out」「Rally」，鎖定原因為英文且不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.en.test.tsx`，it 名稱「英文語系的計分方式選擇器與鎖定原因為英文」

#### Scenario: 英文對戰頁選擇 Rally 後進入計分板

- **WHEN** 在 `/en/matchmaker` 選「Rally」產生本輪，進入第一場的計分板
- **THEN** 設定列顯示「Round: rally to 11」，頁面沒有中文字；對戰頁在 390 寬下沒有水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-play.spec.ts`，test 名稱「英文對戰頁選擇 Rally 後進入計分板顯示 Round: rally to」（E2E 驗收，合併前 gate）
