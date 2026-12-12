# Specification: round-lifecycle

## ADDED Requirements

### Requirement: 休息次數基準與開新球聚的純函式

`packages/pickball-core/src/matchmaker/rest-baseline.ts` SHALL 匯出四個純函式，MUST NOT 修改傳入的 `Player`，SHALL NOT 改動候選排序：

- `restBaseline(players, selfId)`：排除 `selfId` 與暫停出場者後，其餘參賽者 `restCount` 的最小值；沒有時為 `null`。
- `restCountOnJoin(players, selfId, ownRestCount)`：基準為 `null` 時回 `ownRestCount`，否則回兩者較大者。
- `newSessionRestResets(players)`：依名單順序，對 `restCount` 大於 0 者（含暫停出場者）回傳 `{ id, restCount: 0 }`。
- `canStartNewSession(players, round)`：`round` 不為 `null` 或任一參賽者 `restCount` 大於 0 時為 `true`。

#### Scenario: 休息次數基準排除本人與暫停出場者

- **GIVEN** 名單 a（出場中，`restCount` 2）、b（出場中，5）、c（暫停出場，0）
- **WHEN** 分別呼叫 `restBaseline(players, "a")`、`restBaseline(players, "x")`
- **THEN** 前者為 `5`、後者為 `2`
- **驗收**：`packages/pickball-core/test/matchmaker/rest-baseline.test.ts`，it 名稱「restBaseline 取其他出場中參賽者休息次數的最小值，排除本人與暫停出場者」

#### Scenario: 沒有其他出場中參賽者時沒有基準

- **WHEN** 以空名單、只有暫停出場者的名單、只有本人出場中的名單呼叫 `restBaseline`
- **THEN** 三者皆為 `null`
- **驗收**：`packages/pickball-core/test/matchmaker/rest-baseline.test.ts`，it 名稱「沒有其他出場中參賽者時 restBaseline 為 null」

#### Scenario: 加入時的休息次數只升不降

- **GIVEN** 名單 a（出場中，`restCount` 4）、b（出場中，6）
- **WHEN** 以 `ownRestCount` 為 1 與 9 呼叫 `restCountOnJoin(players, "x", ownRestCount)`
- **THEN** 分別為 `4` 與 `9`
- **驗收**：`packages/pickball-core/test/matchmaker/rest-baseline.test.ts`，it 名稱「restCountOnJoin 只升不降：本人較低時提升到基準，較高時保留」

#### Scenario: 沒有基準時保留本人的休息次數

- **GIVEN** 名單只有 a（暫停出場，`restCount` 3）
- **WHEN** 呼叫 `restCountOnJoin(players, "a", 3)` 與 `restCountOnJoin([], "x", 0)`
- **THEN** 分別為 `3` 與 `0`
- **驗收**：`packages/pickball-core/test/matchmaker/rest-baseline.test.ts`，it 名稱「沒有基準時 restCountOnJoin 保留本人的值」

#### Scenario: 開新球聚的歸零名單涵蓋暫停出場者

- **GIVEN** 名單 a（出場中，`restCount` 3）、b（暫停出場，2）、c（出場中，0）
- **WHEN** 呼叫 `newSessionRestResets(players)`
- **THEN** 結果為 `[{ id: "a", restCount: 0 }, { id: "b", restCount: 0 }]`，傳入的名單未被修改
- **驗收**：`packages/pickball-core/test/matchmaker/rest-baseline.test.ts`，it 名稱「newSessionRestResets 對休息次數大於 0 的參賽者（含暫停出場者）產生歸零」

#### Scenario: 有回合或有休息次數時才可開新球聚

- **WHEN** 分別以「無回合、全員 `restCount` 0」「有回合、全員 0」「無回合、一位暫停出場者 `restCount` 1」「空名單、無回合」呼叫 `canStartNewSession`
- **THEN** 依序為 `false`、`true`、`true`、`false`
- **驗收**：`packages/pickball-core/test/matchmaker/rest-baseline.test.ts`，it 名稱「canStartNewSession 在有回合或任一休息次數大於 0 時為真，否則為假」

### Requirement: 開新球聚清除目前回合並把休息次數歸零

回合 store（`useRoundStore` 的結果）SHALL 提供 `startNewSession(): void`，本機與雲端語意相同：MUST 清除目前回合（計時與重複迴避依據隨之消失，下一輪視為首輪、不結算休息次數）、清除所有場次分槽，並把 `newSessionRestResets` 列出者的 `restCount` 設為 `0`；SHALL NOT 改動 `rating`、`gamesPlayed`、`isActive`、歷史與獨立計分板（`scoreboard:current:v1`）。本機模式 MUST 把 `matchmaker:round:v1` 的回合寫為 `null`、移除 `scoreboard:matches:v1`，休息次數經 `updatePlayer` port 寫入。

#### Scenario: 本機模式開新球聚清除回合與分槽並把休息次數歸零

- **GIVEN** 本機模式，已產生兩輪，至少兩位參賽者 `restCount` 大於 0（含一位之後設為暫停出場者），`scoreboard:matches:v1` 有一筆分槽
- **WHEN** 呼叫 `startNewSession()`，之後再產生新一輪
- **THEN** 開新球聚後 `round` 為 `null`、`scoreboard:matches:v1` 已移除、`updatePlayer` 只對 `restCount` 大於 0 者以 `{ restCount: 0 }` 呼叫；新一輪的 `roundNumber` 為 `1` 且沒有任何休息次數結算
- **驗收**：`nextjs-pickball/hooks/useRoundStore.new-session.test.tsx`，it 名稱「本機模式開新球聚清除目前回合與計分板分槽，並把所有參賽者的休息次數歸零」

#### Scenario: 本機模式開新球聚保留強度分數、出場數與歷史

- **GIVEN** 本機模式，已送出一場比分（歷史 1 筆），`scoreboard:current:v1` 有獨立計分板進度
- **WHEN** 呼叫 `startNewSession()`
- **THEN** `history` 仍為 1 筆；`updatePlayer` 的 patch 只含 `restCount`；`scoreboard:current:v1` 的值與呼叫前逐字相同
- **驗收**：`nextjs-pickball/hooks/useRoundStore.new-session.test.tsx`，it 名稱「本機模式開新球聚不改動強度分數、出場數、出場狀態與歷史」

#### Scenario: E2E 本機開新球聚後回到空舞台且休息次數歸零

- **GIVEN** 訪客，名單預置 6 位，其中一位暫停出場且 `restCount` 為 2，對戰頁已產生兩輪
- **WHEN** 按「開新球聚」並在確認框按確認
- **THEN** 舞台區顯示空舞台；`matchmaker:roster:v1` 所有人 `restCount` 為 `0`、`rating` 與 `gamesPlayed` 與操作前相同；`matchmaker:round:v1` 的回合為 `null`；設定區的場地數與操作前相同
- **驗收**：`nextjs-pickball/tests/e2e/specs/new-session.spec.ts`，test 名稱「開新球聚後回到空舞台、休息次數歸零且強度分數保留」

#### Scenario: E2E 取消開新球聚時資料不變

- **GIVEN** 同上，對戰頁已產生兩輪
- **WHEN** 按「開新球聚」後在確認框按取消
- **THEN** 確認框關閉、舞台區仍顯示目前回合；`matchmaker:roster:v1` 與 `matchmaker:round:v1` 與操作前逐字相同
- **驗收**：`nextjs-pickball/tests/e2e/specs/new-session.spec.ts`，test 名稱「取消開新球聚時目前回合與休息次數不變」

### Requirement: 開新球聚的雲端 API

後端 SHALL 提供 `POST /api/matchmaker/new-session`（無 body），以單一 D1 `batch()` 依序：提高版本下限（涵蓋將被刪除的回合與分槽）、刪除本人全部分槽、刪除本人回合、把本人每位參賽者的 `data.restCount` 設為 `0` 且 `version` 加 1（含原本為 0 者）。成功 MUST 回 `200`，body 符合 `@pickball/core/api/round` 的 `NewSessionResponseSchema`（`{ players: [{ data, version }] }`，依名單順序）；沒有資料時回空陣列。SHALL NOT 改動歷史、`scoreboard_current` 與其他使用者的資料；無前提條件，不使用整批守衛。

#### Scenario: 開新球聚刪除回合與分槽並把所有參賽者的休息次數歸零

- **GIVEN** 使用者 A 有 3 位參賽者（`restCount` 2、0、4，其中一位暫停出場）、一個回合、一筆分槽、一筆歷史與獨立計分板資料
- **WHEN** A 呼叫 `POST /api/matchmaker/new-session`
- **THEN** 回 `200`，body 以 `NewSessionResponseSchema` 解析成功，3 位的 `restCount` 皆為 `0`、`version` 皆比呼叫前大 1，其餘欄位不變；`GET /api/matchmaker/round` 回 `{ data: null, version: 0 }`；分槽清單為空；歷史與獨立計分板不變
- **驗收**：`hono-pickball/test/matchmaker-new-session.test.ts`，it 名稱「開新球聚刪除本人的回合與分槽並把所有參賽者的休息次數歸零，其餘欄位不變」

#### Scenario: 沒有任何資料時開新球聚回空名單

- **GIVEN** 使用者沒有任何對戰分配機資料
- **WHEN** 呼叫 `POST /api/matchmaker/new-session`
- **THEN** 回 `200` 與 `{ players: [] }`
- **驗收**：`hono-pickball/test/matchmaker-new-session.test.ts`，it 名稱「沒有任何資料時開新球聚回 200 且名單為空」

#### Scenario: 開新球聚不影響其他使用者

- **GIVEN** A、B 各有參賽者（`restCount` 大於 0）、回合與分槽
- **WHEN** A 呼叫 `POST /api/matchmaker/new-session`
- **THEN** B 的名單、回合、分槽與各自的 `version` 皆不變
- **驗收**：`hono-pickball/test/matchmaker-new-session.test.ts`，it 名稱「開新球聚不影響其他使用者的資料」

#### Scenario: 開新球聚回應的契約

- **WHEN** 以 `NewSessionResponseSchema` 解析 `{ players: [{ data: 合法參賽者, version: 2 }] }` 與 `version` 為 `0` 的同形資料
- **THEN** 前者成功、後者失敗
- **驗收**：`packages/pickball-core/test/api/new-session.test.ts`，it 名稱「NewSessionResponseSchema 接受版本為正整數的參賽者清單並拒絕版本 0」

### Requirement: 回合命令佇列的開新球聚命令

`nextjs-pickball/lib/sync/round-api.ts` SHALL 匯出 `startRemoteNewSession(expectedUserId)`：以 `POST /api/matchmaker/new-session` 帶預期帳號標頭呼叫，並以 `NewSessionResponseSchema` 驗證回應。`lib/sync/round-command-queue.ts` 的 `RoundCommand` SHALL 新增 `kind: "newSession"`，命令自帶送出函式與成功回呼，佇列的建立參數不變。它依先進先出，在先前命令完成後才送出；成功後已確認回合 MUST 為 `{ round: null, version: 0 }`，之後的 transform 以 `null` 為基礎、以版本 0 送出。失敗重試、409 與 401 的處理與既有命令相同。

#### Scenario: 開新球聚命令排在先前命令之後

- **GIVEN** 佇列已確認回合 version 3，排入一個 transform 命令後再排入開新球聚命令
- **WHEN** transform 的 PUT 尚未完成
- **THEN** 開新球聚的送出函式尚未被呼叫；PUT 成功後才呼叫 1 次；其成功後 `getConfirmed()` 為 `{ round: null, version: 0 }`，成功回呼收到回應 1 次
- **驗收**：`nextjs-pickball/lib/sync/round-command-queue.new-session.test.ts`，it 名稱「開新球聚命令在先前命令完成後才送出，成功後已確認回合為 null、版本為 0」

#### Scenario: 開新球聚之後產生的回合以版本 0 送出

- **GIVEN** 佇列已確認回合 version 5
- **WHEN** 依序排入開新球聚命令與一個以收到的回合為基礎產生新回合的 transform 命令
- **THEN** transform 收到的回合為 `null`；回合 PUT 以 version `0` 送出
- **驗收**：`nextjs-pickball/lib/sync/round-command-queue.new-session.test.ts`，it 名稱「開新球聚之後的產生回合命令以沒有回合為基礎並以版本 0 送出」

#### Scenario: 開新球聚請求衝突時停止佇列

- **WHEN** 開新球聚的送出函式回 `{ kind: "conflict" }`
- **THEN** 佇列回報 `conflict` 事件、清空待送命令，成功回呼未被呼叫
- **驗收**：`nextjs-pickball/lib/sync/round-command-queue.new-session.test.ts`，it 名稱「開新球聚請求衝突時停止佇列並回報 conflict」

#### Scenario: 前端以 POST 呼叫開新球聚端點

- **WHEN** 以替身 `fetch` 回 `200` 與合法回應，呼叫 `startRemoteNewSession("u1")`
- **THEN** 請求為 `POST /api/matchmaker/new-session`、帶 `X-Expected-User-Id: u1`、沒有 body；結果為 `{ kind: "ok" }` 且 `value.players` 與回應相同
- **驗收**：`nextjs-pickball/lib/sync/round-api.new-session.test.ts`，it 名稱「startRemoteNewSession 以 POST 呼叫開新球聚端點並帶預期帳號標頭」

### Requirement: 雲端模式的開新球聚

雲端模式的 `startNewSession()` SHALL 把開新球聚命令排入回合命令佇列，並立即以「沒有回合」呈現；排在其後的命令也以此為基礎預測。成功後 MUST 清空雲端分槽，以回應的 `players` 呼叫 `applyRemotePlayers`，並更新後續命令所用的名單。409 時 MUST 重新載入回合、分槽與名單。佇列尚未建立（未啟用或載入中）時 SHALL NOT 送出。

#### Scenario: 雲端模式開新球聚後立即沒有回合並以回應更新名單

- **GIVEN** 雲端模式，已載入回合（version 4）與一筆分槽
- **WHEN** 呼叫 `startNewSession()`，`POST /api/matchmaker/new-session` 回 `200` 與兩位 `restCount` 為 0 的參賽者
- **THEN** 請求完成前 `round` 即為 `null`；完成後 `remoteMatchSlots` 為空、`applyRemotePlayers` 以回應的 `players` 呼叫 1 次，`syncStatus` 回到 `"synced"`
- **驗收**：`nextjs-pickball/hooks/useRemoteRoundStore.new-session.test.tsx`，it 名稱「雲端模式開新球聚後畫面立即沒有回合，成功後清除分槽並以回應的名單更新休息次數」

#### Scenario: 雲端模式開新球聚遇到衝突時重新載入

- **WHEN** `POST /api/matchmaker/new-session` 回 `409`
- **THEN** 重新 `GET` 回合與分槽，並呼叫 `reloadRemotePlayers` 1 次
- **驗收**：`nextjs-pickball/hooks/useRemoteRoundStore.new-session.test.tsx`，it 名稱「雲端模式開新球聚遇到 409 時重新載入回合與名單」

#### Scenario: E2E 雲端模式開新球聚

- **GIVEN** 已登入，雲端名單 5 位，對戰頁已產生兩輪，雲端名單 `restCount` 總和大於 0
- **WHEN** 按「開新球聚」並確認
- **THEN** `POST /api/matchmaker/new-session` 回 `200`；之後 `GET /api/matchmaker/players` 的 `restCount` 總和為 `0`、`GET /api/matchmaker/round` 的 `data` 為 `null`；畫面顯示空舞台且同步狀態為已同步
- **驗收**：`nextjs-pickball/tests/e2e/user-data/new-session-sync.spec.ts`，test 名稱「雲端模式開新球聚後雲端回合清除且名單休息次數歸零」
