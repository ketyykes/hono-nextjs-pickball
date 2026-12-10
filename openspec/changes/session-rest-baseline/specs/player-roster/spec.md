# Specification: player-roster

## ADDED Requirements

### Requirement: 新增參賽者時休息次數取出場中參賽者的最小值

`addPlayer` SHALL 把新參賽者的 `restCount` 設為新增前名單中出場中（`isActive` 為 `true`）參賽者 `restCount` 的最小值，由 `@pickball/core/matchmaker/rest-baseline` 的 `restCountOnJoin` 計算；名單沒有出場中參賽者時為 `0`。這是新增時的初始值，不屬於「參賽者資料模型」所稱的累加，schema 的 `.default(0)` 不變；`gamesPlayed` 仍從 `0` 起算。CSV 匯入（`applyRosterImport`，本機與雲端皆逐列經 `addPlayer`）同樣適用。不經 `addPlayer` 的 JSON 備份還原、`POST /api/import` 與 `POST /api/import/append` SHALL 保留資料中的原值。

#### Scenario: 新增參賽者時休息次數取出場中參賽者的最小值

- **GIVEN** 名單 p1（出場中，`restCount` 4）、p2（出場中，6）、p3（暫停出場，1）
- **WHEN** 呼叫 `addPlayer(roster, input, { id: "p4", now })`
- **THEN** p4 的 `restCount` 為 `4`、`gamesPlayed` 為 `0`、`isActive` 為 `true`；p1～p3 不變
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.rest-baseline.test.ts`，it 名稱「addPlayer 的休息次數取出場中參賽者休息次數的最小值」

#### Scenario: 名單只有暫停出場者時新增參賽者的休息次數為 0

- **GIVEN** 名單只有 p1（暫停出場，`restCount` 5）
- **WHEN** 呼叫 `addPlayer` 新增 p2
- **THEN** p2 的 `restCount` 為 `0`
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.rest-baseline.test.ts`，it 名稱「名單只有暫停出場者時 addPlayer 的休息次數為 0」

#### Scenario: CSV 匯入的新參賽者休息次數取出場中參賽者的最小值

- **GIVEN** 名單 p1（出場中，`restCount` 3）、p2（出場中，7）；一份含兩列的合法名單 CSV
- **WHEN** 以 `applyRosterImport(roster, parsed, { ids: ["n1", "n2"], now })` 匯入
- **THEN** n1、n2 的 `restCount` 皆為 `3`；p1、p2 不變
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.rest-baseline.test.ts`，it 名稱「CSV 匯入的新參賽者休息次數取出場中參賽者的最小值」

## MODIFIED Requirements

### Requirement: 出場狀態切換

參賽者 SHALL 可在「出場中」與「暫停出場」之間切換。暫停出場者在後續的分配演算法中不得被納入候選池，也不得因該輪休息而增加 `restCount`（`prd.md` 4.1.2）。

切換為暫停出場時 `restCount` MUST 不變。恢復出場時 `restCount` MUST 設為 `@pickball/core/matchmaker/rest-baseline` 的 `restCountOnJoin` 結果：本人目前值與其他出場中參賽者 `restCount` 最小值兩者取大（只升不降）；沒有其他出場中參賽者時保持本人的值。候選池的排除行為屬於分配演算法，本 capability SHALL NOT 實作。

實作位於 `nextjs-pickball/lib/matchmaker/roster.ts`；本機與雲端名單 store 皆委派此函式，雲端模式以切換後的整筆參賽者送出 PUT。

#### Scenario: 切換為暫停出場

- **GIVEN** 一位 `isActive` 為 `true` 的參賽者
- **WHEN** 呼叫 `togglePlayerActive(roster, "p1")`
- **THEN** 該筆 `isActive` 變為 `false`，`restCount` 不變
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.test.ts`，it 名稱「togglePlayerActive 切換 isActive 且不影響 restCount」

#### Scenario: 恢復出場

- **GIVEN** 一位 `isActive` 為 `false` 的參賽者
- **WHEN** 再次呼叫 `togglePlayerActive(roster, "p1")`
- **THEN** 該筆 `isActive` 回到 `true`
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.test.ts`，it 名稱「togglePlayerActive 可來回切換」

#### Scenario: 恢復出場時休息次數提升到其他出場中參賽者的最小值

- **GIVEN** 名單 p1（暫停出場，`restCount` 1）、p2（出場中，4）、p3（出場中，6）、p4（暫停出場，0）
- **WHEN** 呼叫 `togglePlayerActive(roster, "p1")`
- **THEN** p1 的 `isActive` 為 `true`、`restCount` 為 `4`；p2～p4 不變
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.rest-baseline.test.ts`，it 名稱「togglePlayerActive 恢復出場時休息次數提升到其他出場中參賽者的最小值」

#### Scenario: 恢復出場時本人休息次數較高則保留

- **GIVEN** 名單 p1（暫停出場，`restCount` 5）、p2（出場中，2）
- **WHEN** 呼叫 `togglePlayerActive(roster, "p1")`
- **THEN** p1 的 `isActive` 為 `true`、`restCount` 仍為 `5`
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.rest-baseline.test.ts`，it 名稱「togglePlayerActive 恢復出場時本人休息次數較高則保留」

#### Scenario: 雲端模式恢復出場以提升後的休息次數寫入

- **GIVEN** 雲端模式，名單已載入 p1（暫停出場，`restCount` 0，version 3）、p2（出場中，3）、p3（出場中，5）
- **WHEN** 呼叫 `togglePlayerActive("p1")`
- **THEN** 畫面上 p1 立即為出場中、`restCount` 為 `3`；送出一次 `PUT /api/matchmaker/players/p1`，body 的 `data.restCount` 為 `3`、`data.isActive` 為 `true`、`version` 為 `3`
- **驗收**：`nextjs-pickball/hooks/useRemoteRosterStore.rest-baseline.test.tsx`，it 名稱「雲端模式恢復出場以提升後的休息次數送出 PUT」

#### Scenario: E2E 恢復出場的參賽者休息次數取出場中參賽者的最小值

- **GIVEN** 訪客，`matchmaker:roster:v1` 預置 A（出場中，`restCount` 3）、B（出場中，5）、C（暫停出場，0）、D（出場中，4）
- **WHEN** 在名單頁對 C 按「恢復出場」
- **THEN** C 顯示為出場中；`matchmaker:roster:v1` 中 C 的 `restCount` 為 `3`，A、B、D 不變
- **驗收**：`nextjs-pickball/tests/e2e/specs/new-session.spec.ts`，test 名稱「恢復出場的參賽者休息次數取出場中參賽者的最小值」

---
