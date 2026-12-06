# Specification: player-roster

## RENAMED Requirements

- FROM: `### Requirement: 參賽者的新增、編輯與刪除`
- TO: `### Requirement: 參賽者的新增、編輯與刪除（Scenario 改名前的暫名）`

## REMOVED Requirements

### Requirement: 參賽者的新增、編輯與刪除（Scenario 改名前的暫名）

**Reason**: openspec 的 MODIFIED 不允許改 Scenario 名稱（validate 與 archive 皆視為省略既有 Scenario），故先改為暫名再移除，由 ADDED 以原 Requirement 名稱重新加入；暫名只存在於本 delta，封存後不會出現在主 spec。

**Migration**: 同名 Requirement 由本檔 ADDED 區段原樣重新加入，只有 Scenario「刪除參賽者」改名為「刪除參賽者後其餘參賽者順序不變」；Requirement 本文與其餘 Scenario 逐字不變。

## ADDED Requirements

### Requirement: 參賽者的新增、編輯與刪除

系統 SHALL 提供純函式 `addPlayer`、`updatePlayer`、`removePlayer` 操作名單，且 MUST 為不可變操作 —— 回傳新的名單物件，SHALL NOT 就地修改傳入的陣列。

`id` 與 `createdAt` MUST 由呼叫端注入，SHALL NOT 於函式內部呼叫 `crypto.randomUUID()` 或 `new Date()` —— 內部產生會使回傳值每次不同，測試只能寬鬆斷言而失去驗證力（見 design Decision 4）。

新增時若未提供顏色，系統 SHALL 自動配色。刪除單一參賽者 MUST 經使用者確認（`prd.md` 第 10 節）。

實作位於 `nextjs-pickball/lib/matchmaker/roster.ts`。

#### Scenario: 新增參賽者

- **GIVEN** 一份空名單
- **WHEN** 呼叫 `addPlayer(roster, input, { id: "p1", now: "2026-08-15T00:00:00.000Z" })`
- **THEN** 回傳含一筆參賽者的**新**陣列，其 `id` 與 `createdAt` 為注入值，`restCount`／`gamesPlayed` 為 0，`isActive` 為 `true`，且原陣列未被修改
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.test.ts`，it 名稱「addPlayer 回傳新陣列且不修改原陣列，id 與 createdAt 取自注入值」

#### Scenario: 編輯既有參賽者

- **GIVEN** 名單中存在 `id` 為 `"p1"` 的參賽者
- **WHEN** 呼叫 `updatePlayer(roster, "p1", { rating: 4.5 })`
- **THEN** 該筆的 `rating` 變為 `4.5`，其餘欄位與其他參賽者不變
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.test.ts`，it 名稱「updatePlayer 只改指定欄位，其餘欄位與他人不受影響」

#### Scenario: 編輯不存在的 id

- **WHEN** 對不存在的 `id` 呼叫 `updatePlayer`
- **THEN** 回傳的名單與原名單內容相等，SHALL NOT 新增任何參賽者
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.test.ts`，it 名稱「updatePlayer 遇到不存在的 id 時不新增也不改動」

#### Scenario: 刪除參賽者後其餘參賽者順序不變

- **GIVEN** 名單中有三位參賽者
- **WHEN** 呼叫 `removePlayer(roster, "p2")`
- **THEN** 回傳僅含另外兩位的新陣列，順序不變
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.test.ts`，it 名稱「removePlayer 移除指定 id 並保持其餘順序」

#### Scenario: 強度分數 round 至兩位小數

- **WHEN** 以 `rating: 3.456` 新增或編輯
- **THEN** 儲存值為 `3.46`
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.test.ts`，it 名稱「rating 寫入前 round 至兩位小數」
