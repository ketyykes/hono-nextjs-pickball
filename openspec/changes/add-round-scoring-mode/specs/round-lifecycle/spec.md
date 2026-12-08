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

#### Scenario: 尚未開始計分時可改計分方式，已開始後拒絕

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

#### Scenario: 本機 store 在已開始計分時拒絕更改

- **GIVEN** 本機回合已有一場完成
- **WHEN** 呼叫 `setScoringMode("rally")`
- **THEN** 結果 `ok` 為 `false`、`code` 為 `"scoring-started"`，回合與 `matchmaker:round:v1` 內的 `scoringMode` 仍為 `"sideOut"`
- **驗收**：`nextjs-pickball/hooks/useRoundStore.test.tsx`，it 名稱「已有場次完成時 setScoringMode 失敗且回合不變」

#### Scenario: 雲端資料尚未就緒時拒絕更改

- **GIVEN** 雲端回合已有畫面上的回合，但因衝突正在重新載入（資料尚未就緒）
- **WHEN** 呼叫 `setScoringMode("rally")`
- **THEN** 結果 `ok` 為 `false`、`code` 為 `"scoring-started"`、`messageKey` 為 `cloudNotReady` 且沒有 `message` 欄位，畫面上的回合不變且不送出回合 PUT
- **驗收**：`nextjs-pickball/hooks/useRemoteRoundStore.test.tsx`，it 名稱「雲端資料尚未就緒時 setScoringMode 回傳 cloudNotReady 且不送出 PUT」

## MODIFIED Requirements

### Requirement: 回合資料模型

系統 SHALL 以 zod schema 定義「目前回合」，欄位對應 `prd.md` 6.1 與 6.5：

| 欄位 | 型別 | 規格 |
|---|---|---|
| `roundNumber` | number | 1 起算的正整數，每產生一輪 +1 |
| `createdAt` | string | ISO 8601，由呼叫端注入 |
| `format` | `"singles" \| "doubles"` | 沿用 `match-allocation` 的 `MatchFormat`，SHALL NOT 另行定義 |
| `courtCount` | number | 1～8 的整數 |
| `targetScore` | `11 \| 15 \| 21` | 每輪設定，見「目標分數為每輪設定」 |
| `matches` | RoundMatch[] | 本輪對戰清單，見下表 |
| `restingPlayerIds` | string[] | 本輪休息名單（僅 id） |
| `seenSignatures` | `{ teammateKeys, opponentKeys, fullMatchKeys }` | 三組字串陣列，本輪分配所用的重複比對基準 |
| `timer` | `{ durationMinutes, startedAt } \| null` | 本輪計時設定；預設（不計時）為 `null`，見「回合計時器」 |
| `scoringMode` | `"sideOut" \| "rally"` | 本輪計分方式；預設（發球得分制）為 `"sideOut"`，見「計分方式為每輪設定」 |

單一場次 `RoundMatch` 的欄位：

| 欄位 | 型別 | 規格 |
|---|---|---|
| `id` | string | 場次識別碼，由呼叫端注入 |
| `courtNumber` | number | 1 起算的正整數 |
| `format` | `"singles" \| "doubles"` | 與所屬回合一致 |
| `doublesComposition` | 選填 | 僅雙打場次帶有，沿用 `match-allocation` 的事後標示 |
| `teams` | `[RoundTeam, RoundTeam]` | 第一隊與第二隊，各含 `playerIds` 與 `rating`（隊伍分數） |
| `status` | `"pending" \| "scoring" \| "completed"` | 見下方狀態語意 |
| `scores` | `{ teamA, teamB } \| null` | 最終比分，非負整數；未完成時為 `null` |
| `winner` | `"teamA" \| "teamB" \| "draw" \| null` | 勝方；兩隊比分相同的計時回合為 `"draw"`（見「比分驗證」），SHALL NOT 於非計時回合出現；未完成時為 `null` |
| `completedAt` | `string \| null` | 完成時間，ISO 8601；未完成時為 `null` |
| `playerRatings` | `{ playerId, before, after }[]` | 該場每位球員的賽前與賽後分數；`before` 於建立回合時填入，`after` 未完成時為 `null` |

場次狀態的語意（`prd.md` 6.5）：

- `pending`——已排定但尚未開始，是「未完成場次」的唯一可重排對象。
- `scoring`——**進行中**，已開始計分但尚未判定勝負。本 capability SHALL 在 schema 與「未完成」判定中接受此值，但 SHALL NOT 自行產生它——實際的進入時機需要場邊計分的銜接，屬後續 milestone。先納入 schema 是為了避免對 `matchmaker:round:v1` 做破壞性遷移（沿用 `player-roster` 對 `restCount`／`gamesPlayed` 的同一教訓）。
- `completed`——已完成，MUST 同時帶齊 `scores`、`winner`、`completedAt`，且 `playerRatings` 每筆的 `after` MUST 為數字。已完成場次 SHALL NOT 再次送出比分（`prd.md` 6.5）。`winner` 為 `"draw"` 時同樣視為「已帶有 winner」（非 `null`），不觸發「completed 場次必須帶有 winner」的驗證失敗。

回合的球員只保存 **id 與該輪的分數快照**，SHALL NOT 內嵌整個 `Player` 物件——姓名、顏色、`isActive` 等欄位由名單即時解析。回合與名單雙寫同一份資料會在使用者於回合進行中改名或改分數時產生兩個互相矛盾的真相（見 design Decision 3）。

`timer` 欄位於本 capability（M14）新增，型別為 `{ durationMinutes: 10 | 15 | 20; startedAt: string | null } | null`。SHALL 以 `.nullable().default(null)` 定義，使既有（不含本欄位的）`matchmaker:round:v1` 資料仍可通過驗證且被判讀為「不計時」，SHALL NOT 因新增本欄位而 bump storage key 版本——`scoreboard` capability 的「向後相容策略」與 M6 對 `courtNumber` 的 delta 已為此模式立下先例。完整的行為定義（設定、鎖定、開始、倒數判定、重排與新一輪時的重置語意）見「回合計時器」Requirement。

`scoringMode` 欄位於回合資料已持久化之後才加入，SHALL 以 `.default("sideOut")` 定義，理由與 `timer` 相同：不含本欄位的既有資料仍可通過驗證且被判讀為發球得分制，SHALL NOT 因此 bump storage key 版本。完整行為見「計分方式為每輪設定」與「回合計分方式欄位的向後相容」。

實作位於 `packages/pickball-core/src/matchmaker/round-types.ts`。

#### Scenario: 合法回合通過驗證

- **WHEN** 以完整合法欄位呼叫 `RoundSchema.safeParse`
- **THEN** `success` 為 `true`
- **AND** `roundNumber` 為 `0` 或負數時驗證失敗
- **驗收**：`nextjs-pickball/lib/matchmaker/round-types.test.ts`，it 名稱「合法回合通過驗證，roundNumber 非正整數時失敗」

#### Scenario: 場次狀態僅接受三個列舉值

- **WHEN** `status` 為 `"pending"`、`"scoring"` 或 `"completed"`
- **THEN** 驗證通過
- **AND** 為 `"done"` 這類未列舉的值時驗證失敗
- **驗收**：`nextjs-pickball/lib/matchmaker/round-types.test.ts`，it 名稱「場次狀態僅接受 pending、scoring、completed」

#### Scenario: 完成場次必須帶齊比分、勝方與完成時間

- **WHEN** `status` 為 `"completed"` 但 `scores`、`winner` 或 `completedAt` 其中之一為 `null`
- **THEN** 驗證失敗
- **AND** `status` 為 `"pending"` 且三者皆為 `null` 時驗證通過
- **驗收**：`nextjs-pickball/lib/matchmaker/round-types.test.ts`，it 名稱「completed 場次缺少比分、勝方或完成時間時驗證失敗」

#### Scenario: 舊資料缺少 timer 欄位時以 null 通過驗證

- **GIVEN** 一份合法回合資料，但不含 `timer` 欄位（模擬 M14 之前寫入的既有資料）
- **WHEN** 以 `RoundSchema.safeParse` 驗證
- **THEN** `success` 為 `true`，且解析結果的 `timer` 為 `null`
- **驗收**：`nextjs-pickball/lib/matchmaker/round-types.test.ts`，it 名稱「回合資料缺少 timer 欄位時以 null 通過驗證，向後相容既有資料」

#### Scenario: winner 欄位新增 draw 列舉值

- **WHEN** 一個 `completed` 場次的 `winner` 為 `"draw"`、`scores` 兩隊比分相同，其餘欄位合法
- **THEN** 驗證通過
- **AND** `winner` 為 `"tie"` 這類未列舉的字面量時驗證失敗
- **驗收**：`nextjs-pickball/lib/matchmaker/round-types.test.ts`，it 名稱「winner 欄位新增 draw 列舉值且 completed 場次可帶 draw」

---

### Requirement: 登入時回合與場次分槽以雲端為準

`useRoundStore(options)` SHALL 為選擇器：`resolveStorageMode(useSession())` 為 `"remote"` 時回傳 `hooks/useRemoteRoundStore.ts` 的結果，為 `"local"` 時回傳本機實作
`useLocalRoundStore`（同檔，函式本體與本 change 前的 `useRoundStore` 相同），為 `"pending"` 時回傳等待中結果（`round` 為 `null`、`history` 為空陣列、`syncStatus` 為 `"pending"`（session 無法確認時為 `"unavailable"`）、`remoteMatchSlots` 為 `null`、操作皆回傳 `ok: false`，見 `user-data-sync`「資料來源確定前的等待中畫面」與「session 無法確認時的阻擋畫面與本機備援」）。回傳物件 MUST 保留既有的 `round`、`history`、`droppedCount` 與八個操作（簽章不變），另加：

- `syncStatus: DataStatus`（本機模式在本機回合讀入前為 `"pending"`、讀入後恆為 `"local"`）。
- `remoteMatchSlots: Record<string, ScoreboardState> | null`：雲端模式為雲端目前回合的分槽；本機模式恆為 `null`（呼叫端沿用既有的 `readMatchSlots()`）。

`UseRoundStoreOptions` 加入 `applyRemotePlayers: (items: { data: Player; version: number }[]) => void` 與 `reloadRemotePlayers: () => void`（皆由 `useRosterStore` 提供，見 `player-roster`）。

雲端實作 `useRemoteRoundStore({ enabled, players, updatePlayer, applyRemotePlayers, reloadRemotePlayers, onUnauthorized })` MUST：

1. `enabled` 由 false 變 true 時同時 `GET /api/matchmaker/round` 與 `GET /api/matchmaker/slots`（`loading`）；兩者皆成功後以回應取代狀態（`synced`），SHALL NOT 立即寫回。任一失敗為 `load-failed`，之後所有操作 MUST 不送出請求、不改變狀態。
2. `history` 恆為空陣列、`droppedCount` 恆為 0（歷史的讀取上雲屬 B8）。
3. 回合變更操作（`generateRound`、`resetIncompleteMatches`、`setTargetScore`、`setScoringMode`、`setTimerDuration`、`startTimer`、`swapMatchPlayer`）MUST 以既有純函式在目前顯示的回合上計算並**同步**回傳結果；
   成功時樂觀更新畫面，並把「對回合套用此操作」的**命令**排入命令佇列（`lib/sync/round-command-queue.ts`），SHALL NOT 直接排入計算好的回合資料。
4. 命令佇列 MUST 單一在途、先進先出；送出時以**最新已確認的雲端回合**重新套用命令（連續的回合變更命令合併為一次 `PUT /api/matchmaker/round`，帶已確認的 version）——
   因此送出比分回應中的回合不會被其後排隊的回合 PUT 以舊資料覆蓋。重新套用失敗（例：換人對象已不在休息名單）的命令 MUST 被丟棄。
   `generateRound` 的休息次數結算（`restSettlements`）MUST 在該次回合 PUT 成功後才經 `updatePlayer` 套用；回合 PUT 衝突時丟棄。
5. `submitScore(matchId, rawScoreA, rawScoreB)` MUST 先以核心 `submitScore` 在目前顯示的回合與名單上預先驗證並同步回傳結果；失敗時不排入佇列。
   成功時排入**不合併**的送出命令（同一 `matchId` 已在佇列中時不重複排入），樂觀顯示該場完成；送出時以 `POST /api/matchmaker/round/matches/:matchId/score` 帶已確認的回合 version。
   回應成功後 MUST 以回應的回合取代已確認回合、從 `remoteMatchSlots` 移除該場，並以 `applyRemotePlayers(response.players)` 寫入名單——SHALL NOT 經 `updatePlayer` 逐人 PUT 評分。
6. 任一命令收到 409 → 清空佇列、重新載入回合與分槽、`conflict`，並 MUST 呼叫 `reloadRemotePlayers()`（另一裝置送出比分時評分也已改變）；401 → `onUnauthorized` 並停止；
   `failed` 依 `createLatestWinsSaver` 相同的退避表重試（`retrying`）；`rejected` 停止並回報 `rejected`。
7. 回合 PUT 成功後 MUST 從 `remoteMatchSlots` 移除不屬於新回合的場次（與伺服器 batch 的清理一致）。

對戰頁（`app/matchmaker/page.tsx`）在雲端模式 MUST 以 `remoteMatchSlots` 作為自動回填與目標分數鎖定（`isTargetScoreLocked`）的分槽來源；
自動回填 MUST 呼叫 `submitScore`（同一入口），SHALL NOT 呼叫 `clearMatchSlots`——伺服器已在送出比分的 batch 內刪除該分槽（滿足「計分板結果的自動回填共用送出 pipeline」的「回填成功後清除分槽」）。
`isContentBlocked(syncStatus)`（`pending`、`unavailable`、`loading`／`load-failed`）時以 `SyncStatusNotice` 取代主要內容，其餘非 `local` 狀態疊加提示；`local` 時不渲染任何同步元素（與 B6 相同）。

`CourtCard` 在雲端模式導向 `/scoreboard?match=<id>` 前 MUST 先以 `PUT /api/matchmaker/slots/:matchId`（version 0，種子資料沿用 `buildMatchSlotSeed`）建立分槽並等待結果：
成功或 409（分槽已存在）即導向；其他結果 MUST 顯示繁體中文錯誤且不導向。本機模式沿用既有 `ensureMatchSlot`。

回合、分槽與送出比分的請求 MUST 經 `nextjs-pickball/lib/sync/round-api.ts` 的薄包裝（一律經 `requestJson`）。

#### Scenario: 回合 API 包裝的請求形狀

- **WHEN** 分別呼叫回合、分槽與送出比分的包裝函式
- **THEN** `requestJson` 依序收到正確的方法、路徑（`/api/matchmaker/round`、`/api/matchmaker/slots`、`/api/matchmaker/slots/<id>`、`/api/matchmaker/round/matches/<id>/score`）、body 與回應 schema
- **驗收**：`nextjs-pickball/lib/sync/round-api.test.ts`，it 名稱「回合 API 包裝以正確的方法、路徑與 body 呼叫 requestJson」

#### Scenario: 命令佇列單一在途並合併連續的回合變更

- **GIVEN** 一個 PUT 在途
- **WHEN** 依序排入回合變更 A、B 與送出比分 S，之後在途的 PUT 成功
- **THEN** 下一個請求為一次 PUT，其資料為「已確認回合依序套用 A、B」的結果；之後才送出 S
- **驗收**：`nextjs-pickball/lib/sync/round-command-queue.test.ts`，it 名稱「單一在途且連續的回合變更合併為一次 PUT，送出比分不合併」

#### Scenario: 命令以最新已確認回合重新套用

- **GIVEN** 佇列為 [送出比分 S（`m1`）, 回合變更 T（改計時長度）]
- **WHEN** S 成功，回應的回合中 `m1` 為 `completed`
- **THEN** T 的 PUT 資料以該回應回合為基礎（`m1` 仍為 `completed`），version 為回應的 version
- **驗收**：`nextjs-pickball/lib/sync/round-command-queue.test.ts`，it 名稱「排隊中的回合變更以最新已確認回合重新套用，不覆蓋送出比分的結果」

#### Scenario: 命令佇列的失敗分類

- **WHEN** 分別讓請求回 `conflict`、`unauthorized`、`rejected`、`failed`
- **THEN** 前三者清空佇列並各自回報；`failed` 依退避表重試同一請求
- **驗收**：`nextjs-pickball/lib/sync/round-command-queue.test.ts`，it 名稱「衝突、未授權與拒絕時清空佇列，網路失敗時依退避表重試」

#### Scenario: 已登入時改用雲端回合

- **GIVEN** mock `useSession` 為已登入，GET 回合回 version 2 的回合、GET 分槽回一筆
- **WHEN** `useRoundStore()` mount
- **THEN** `round` 為雲端回合、`remoteMatchSlots` 含該分槽、`syncStatus` 為 `synced`、`history` 為空陣列
- **驗收**：`nextjs-pickball/hooks/useRoundStore.test.tsx`，it 名稱「已登入時改用雲端回合並回傳 syncStatus 與雲端分槽」

#### Scenario: 訪客或 session 載入中時走本機回合

- **GIVEN** mock `useSession` 為 `loading`（不帶上次登入提示 `signedInHint`）或訪客
- **WHEN** `useRoundStore()` mount 並產生一輪
- **THEN** `syncStatus` 為 `local`、`remoteMatchSlots` 為 `null`；`matchmaker:round:v1` 有資料；沒有任何 `/api/matchmaker/*` 請求
- **驗收**：`nextjs-pickball/hooks/useRoundStore.test.tsx`，it 名稱「session 載入中或訪客時走本機回合且 syncStatus 為 local」

#### Scenario: 雲端產生對戰後休息次數在回合儲存成功後才結算

- **GIVEN** `enabled: true`，雲端無回合
- **WHEN** `generateRound(...)`，回合 PUT 回 ok
- **THEN** `generateRound` 同步回傳成功並立即顯示新回合；`updatePlayer` 只在 PUT 成功後才以休息次數被呼叫
- **AND** 若 PUT 回 409，`updatePlayer` 不被呼叫
- **驗收**：`nextjs-pickball/hooks/useRemoteRoundStore.test.tsx`，it 名稱「generateRound 樂觀顯示並在回合 PUT 成功後才結算休息次數」

#### Scenario: 雲端送出比分以回應更新回合與名單且不逐人 PUT

- **GIVEN** `enabled: true`，回合 version 3 有 `pending` 的 `m1`
- **WHEN** `submitScore("m1", "11", "7")`，POST 回 200（version 4、四位球員）
- **THEN** 同步回傳 `ok: true`；POST body 為 `{ scoreA: "11", scoreB: "7", roundVersion: 3 }`；`applyRemotePlayers` 以回應的四位被呼叫一次；`updatePlayer` 未被呼叫；沒有任何對 `/api/matchmaker/players` 的 PUT
- **驗收**：`nextjs-pickball/hooks/useRemoteRoundStore.test.tsx`，it 名稱「submitScore 以 POST 送出並以回應更新回合與名單，不逐人 PUT 評分」

#### Scenario: 雲端送出比分的預先驗證失敗時不送出

- **WHEN** `submitScore("m1", "", "7")`
- **THEN** 同步回傳 `ok: false`、`code` 為 `empty-field`；沒有任何 POST
- **驗收**：`nextjs-pickball/hooks/useRemoteRoundStore.test.tsx`，it 名稱「submitScore 預先驗證失敗時同步回傳錯誤且不送出請求」

#### Scenario: 同一場次重複送出只排入一次

- **WHEN** POST 尚在途時再次 `submitScore("m1", "11", "7")`
- **THEN** POST 只被呼叫一次
- **驗收**：`nextjs-pickball/hooks/useRemoteRoundStore.test.tsx`，it 名稱「同一場次的送出在佇列中時不重複排入」

#### Scenario: 雲端回合衝突時整份重新載入

- **WHEN** 回合 PUT 回 409，重新 GET 回另一份回合與分槽
- **THEN** `round` 與 `remoteMatchSlots` 為重新載入的值、`syncStatus` 為 `conflict`、`reloadRemotePlayers` 被呼叫一次；佇列中其餘命令不再送出
- **驗收**：`nextjs-pickball/hooks/useRemoteRoundStore.test.tsx`，it 名稱「回合 PUT 或送出比分回 409 時清空佇列、重新載入並回報 conflict」

#### Scenario: 雲端回合載入失敗與 401

- **WHEN** GET 回 500；另一次 mount 時 GET 回 401
- **THEN** 前者 `load-failed` 且之後的操作不送出請求；後者 `onUnauthorized` 被呼叫一次
- **驗收**：`nextjs-pickball/hooks/useRemoteRoundStore.test.tsx`，it 名稱「載入失敗時回報 load-failed 且不送出，401 時呼叫 onUnauthorized」

#### Scenario: 停用時不發回合請求

- **WHEN** 以 `enabled: false` mount 並呼叫各操作
- **THEN** fetch 未被呼叫
- **驗收**：`nextjs-pickball/hooks/useRemoteRoundStore.test.tsx`，it 名稱「enabled 為 false 時不發出任何回合請求」

#### Scenario: 登入後產生的回合由雲端還原且另一裝置看到相同回合

- **GIVEN** 以測試帳號登入、雲端資料已清空，名單有四位
- **WHEN** 在對戰頁產生一輪、等到 `[data-sync-status="synced"]`、重新整理；再以同一 storage state 開另一個 context
- **THEN** 兩者都看到相同的場次組合；本機 `matchmaker:round:v1` 不存在
- **驗收**：`nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts`，test 名稱「登入後產生的回合在重新整理與另一個 context 中由雲端還原」

#### Scenario: 登入時經計分板完成的場次寫入雲端並清除分槽

- **GIVEN** 以測試帳號登入，已產生一輪
- **WHEN** 從場地卡進入計分板、打到一方獲勝、回到對戰頁並等到同步完成
- **THEN** 該場顯示為已完成；參賽者頁中勝方的強度高於送出前；`GET /api/matchmaker/slots` 不含該場
- **驗收**：`nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts`，test 名稱「登入時經計分板完成的場次由雲端寫入評分並清除分槽」

#### Scenario: 另一裝置先送出同一場比分時顯示衝突提示

- **GIVEN** context A 與 B 都已載入同一回合
- **WHEN** A 對 `m1` 送出比分並同步完成，之後 B 也對 `m1` 送出不同比分
- **THEN** B 顯示「資料已在其他裝置更新，已重新載入最新資料」，`m1` 的比分為 A 送出的那個
- **驗收**：`nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts`，test 名稱「另一裝置先送出同一場比分時顯示衝突提示並載入最新回合」

#### Scenario: 雲端回合載入失敗時對戰頁顯示錯誤

- **GIVEN** 以 `page.route` 讓 `GET /api/matchmaker/round` 回 500
- **WHEN** 開啟 `/matchmaker`
- **THEN** 顯示「無法載入雲端資料，請重新整理頁面」，產生對戰的按鈕不存在
- **驗收**：`nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts`，test 名稱「雲端回合載入失敗時對戰頁顯示錯誤提示」
