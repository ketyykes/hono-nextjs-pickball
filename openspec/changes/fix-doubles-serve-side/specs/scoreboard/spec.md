# Specification: scoreboard

## ADDED Requirements

### Requirement: 發球得分制雙打的發球位置

雙打且為發球得分制時，發球位置 SHALL 依 2026 USA Pickleball 規則書 5.B 判定，以發球方**本次取得發球權後的得分數**為準：第一發球員偶數分在右場、奇數分在左場；第二發球員相反。開局第一輪只有先發球員一人發球，SHALL 依該隊分數判定，偶數右場、奇數左場。

此判定 SHALL 由核心 `resolveServeSide(state)` 提供（`packages/pickball-core/src/scoreboard/rules.ts`），得分數由 `history` 重播得出，SHALL NOT 為此新增儲存欄位。單打與落地得分制 SHALL 沿用 `getServeSide`。重播結果與狀態的比分、發球方或發球員編號不符時，SHALL 退回分數奇偶且不拋錯。計分板發球指示與錄影字幕 SHALL 使用此函式。

#### Scenario: 換發後由右場先發

- **GIVEN** 我方先發，我方連贏 3 球、對方贏 1 球、我方再贏 2 球，我方以 3 分拿回發球權
- **WHEN** 判定發球位置
- **THEN** 發球員為 #1，位置為右場
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「換發後第一發球員從右場先發，與該隊分數奇偶無關」

#### Scenario: 同一輪得分後左右交替

- **GIVEN** 承上，我方 3 分、第一發球員在右場
- **WHEN** 我方再贏 1 球，接著再贏 1 球
- **THEN** 4 分時為左場，5 分時為右場
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「同一輪每得一分左右交替」

#### Scenario: 第二發球員從另一側接手

- **GIVEN** 對方先發且第一球即失去發球權
- **WHEN** 我方第一發球員分別在得 0 分與得 1 分後失球
- **THEN** 我方第二發球員接手時，0 分者在左場、1 分者在右場
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「第一發球員失球後，第二發球員從另一側發球」

#### Scenario: 開局第一輪依分數奇偶

- **GIVEN** 雙打以 0-0-2 開局
- **WHEN** 先發方尚未得分，以及連得 1 分、2 分
- **THEN** 位置依序為右場、左場、右場
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「開局 0-0-2 從右場發，第一輪依分數奇偶交替」

#### Scenario: 單打與落地得分制沿用分數奇偶

- **GIVEN** 單打發球得分制，以及雙打落地得分制，發球方換發後皆為奇數分
- **WHEN** 判定發球位置
- **THEN** 兩者皆為左場，與 `getServeSide` 相同
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「單打與落地得分制雙打沿用分數奇偶」

#### Scenario: 得分歷史對不上時退回分數奇偶

- **GIVEN** 雙打發球得分制、我方 7 分、對方 5 分、對方發球、發球員 #2、`history` 為空
- **WHEN** 判定發球位置
- **THEN** 回傳左場（5 為奇數），不拋錯；對方為 4 分時回傳右場
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「得分歷史與狀態不符時退回分數奇偶且不拋錯」

#### Scenario: 所有短局面與實際站位一致

- **GIVEN** 只依規則書搬動四位球員的站位追蹤器，不使用分數計算位置
- **WHEN** 窮舉 10 球以內、兩種先發方的所有局面
- **THEN** 每個局面的發球位置都與追蹤器中發球員所站的一側相同；各隊開局在右側的球員，於該隊偶數分時都在右側（5.B.3）
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「十球以內的所有局面都與四人站位追蹤器一致」

#### Scenario: 計分板發球指示採用新判定

- **GIVEN** 雙打發球得分制：（一）我方以 3 分拿回發球權；（二）我方 0 分、第二發球員接手
- **WHEN** 渲染我方面板
- **THEN** 發球指示依序為「Server #1 · 右場」與「Server #2 · 左場」
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.test.tsx`，it 名稱「換發後的第一發球員顯示右場」與「第二發球員接手後顯示另一側」

## MODIFIED Requirements

### Requirement: 計分規則 — Traditional Side-Out

計分方式為發球得分制（`scoringMode === "sideOut"`，預設值）時，系統 SHALL 依 2026 USA Pickleball 官方 Traditional（side-out）規則計分：僅發球方可得分；比賽到**使用者設定的目標分數**（`targetScore`，可選 11／15／21，預設 11），需贏 2 分（延長賽持續到差距 ≥ 2）。三種分制的延長賽規則一致，且 SHALL NOT 設定分數上限（cap）—— 官方規則的 11／15／21 分制皆為 win by 2 且無 cap。落地得分制的得分與發球權規則見「計分規則 — 落地得分制」Requirement；目標分數與勝利判定兩種計分方式共用。

勝利判定 `isGameWon(scores, targetScore)` 的第二個參數 MUST 為必填，SHALL NOT 提供預設值 —— 給定預設值會讓任何漏傳的呼叫點靜默退回 11 分制，且既有測試會直接通過而失去 TDD 紅燈。

實作位於 `packages/pickball-core/src/scoreboard/rules.ts` 與 `packages/pickball-core/src/scoreboard/reducer.ts`；驗收錨點為 `nextjs-pickball/lib/scoreboard/rules.test.ts` 與 `nextjs-pickball/lib/scoreboard/reducer.test.ts`。

#### Scenario: 發球方得分

- **WHEN** 使用者按下「贏這球+」且當前發球方與按鈕對應隊伍相同
- **THEN** 該隊分數 +1，發球權不變，`history` push 一筆 RALLY_WON
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「發球方贏 → 該方 +1，發球權不變」

#### Scenario: 接發方贏球 — 單打 side-out

- **WHEN** 單打模式，使用者按下接發方的「贏這球+」
- **THEN** 分數不變，發球權移交給接發方（side-out）
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「接發方贏 → side-out，雙方分數不變」

#### Scenario: 接發方贏球 — 雙打 server #1 失球

- **WHEN** 雙打，目前發球員為 #1，接發方贏球
- **THEN** 發球權不轉移，同隊改由 #2 接手發球（serverNumber 1→2）
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「發球方 #1 輸 → 同隊 #2 接手」

#### Scenario: 接發方贏球 — 雙打 server #2 失球

- **WHEN** 雙打，目前發球員為 #2，接發方贏球
- **THEN** side-out，對方獲得發球權，serverNumber 重置為 1
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「發球方 #2 輸 → side-out 給對方，serverNumber 重置為 1」

#### Scenario: 0-0-2 起手規則

- **WHEN** 雙打比賽開始（isFirstServiceOfGame=true，serverNumber=2），開賽方失球
- **THEN** 直接 side-out，不給該隊 #1 機會（isFirstServiceOfGame 變 false）
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「預設為雙打、我方先發、0-0-2 起手」

#### Scenario: 發球位置推導

- **GIVEN** 單打，發球方當局得分為 N
- **WHEN** 顯示發球指示
- **THEN** N 為偶數 → 從右場發（right）；N 為奇數 → 從左場發（left）；雙打見「發球得分制雙打的發球位置」Requirement
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「發球方分數偶數時從右場發」與「發球方分數奇數時從左場發」

#### Scenario: 首球由 setup 轉入 playing

- **WHEN** `status === "setup"` 時發生第一次 RALLY_WON
- **THEN** `status` 變 `"playing"` 並記錄第一筆 history
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「首次 RALLY_WON 從 setup → playing 並記錄 history」

#### Scenario: 勝利條件

- **WHEN** 任一方分數 ≥ `targetScore` 且差距 ≥ 2
- **THEN** `status` 變 `"finished"`，GameOverDialog 自動開啟顯示勝方與比分
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「達到勝利條件時 → status=finished, winner 設定」

#### Scenario: 15 分制與 21 分制的勝利判定

- **GIVEN** `targetScore` 為 15 或 21
- **WHEN** 呼叫 `isGameWon({ us, them }, targetScore)`
- **THEN** 15 分制下 `{us:15, them:13}` → 我方勝、`{us:15, them:14}` → 未勝（延長）、`{us:16, them:14}` → 我方勝；21 分制下 `{us:21, them:19}` → 我方勝、`{us:21, them:20}` → 未勝
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「15 分制：達 15 且差距 ≥ 2 → 勝，差距 1 → 延長」與「21 分制：達 21 且差距 ≥ 2 → 勝，差距 1 → 延長」

#### Scenario: 未達目標分數不判勝

- **GIVEN** `targetScore` 為 15
- **WHEN** 比分達到 11-0
- **THEN** `isGameWon` 回傳未勝，`status` 維持 `"playing"`，GameOverDialog 不開啟
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「15 分制：11-0 尚未達標 → 未贏」；E2E 為 `nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「15 分制下連贏 11 球不觸發 GameOverDialog」

#### Scenario: 結束後不再接受計分

- **WHEN** `status === "finished"` 時再 dispatch RALLY_WON
- **THEN** state 不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「finished 後 RALLY_WON 被 ignore」
