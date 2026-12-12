# Design: session-rest-baseline

## Context

propose 撰寫時 `main` HEAD 為 `f517fda48d351dd3c44cb3bfa9d5d1ce2dca0a72`（「docs: runbook 記錄 P3 propose 與目前狀態」）。以下行號皆以此為準，apply 1.2 以分支起點重新核對。

| # | 現況 | 位置 |
|---|---|---|
| 1 | 候選排序：`restCount` 遞減 → `rating` 遞減 → 名單順序（穩定） | `packages/pickball-core/src/matchmaker/candidates.ts:14-19` |
| 2 | 休息結算：產生新一輪時，對上一輪休息名單 `restCount + 1`；結算在選人之後才套用，所以第 N 輪選人看不到第 N-1 輪的休息 | `packages/pickball-core/src/matchmaker/round.ts:247`（`computeRestSettlements`）、`:350` |
| 3 | `addPlayer` 固定 `restCount: 0`；`togglePlayerActive` 只翻轉 `isActive` | `nextjs-pickball/lib/matchmaker/roster.ts:86-99`、`:125` |
| 4 | 本機與雲端名單 store 都委派上列純函式 | `hooks/useRosterStore.ts`（reducer `ADD_PLAYER`／`TOGGLE_ACTIVE`）、`hooks/useRemoteRosterStore.ts:324`、`:353`（`applyChange` 後以整筆參賽者 PUT） |
| 5 | CSV 匯入逐列以 `addPlayer` 建立，本機與雲端共用 | `lib/matchmaker/roster-csv.ts:309`、`lib/matchmaker/remote-transfer.ts:83` |
| 6 | JSON 還原與兩個匯入 API 直接寫入整筆參賽者，不經 `addPlayer` | `lib/matchmaker/transfer-storage.ts`、`lib/sync/local-import.ts` |
| 7 | 本機回合 store 的 `generateRound` 先 dispatch 新回合，再經 `updatePlayer` port 寫休息結算；reducer 沒有「清除回合」的 action | `hooks/useRoundStore.ts:240-257`、`:81-97` |
| 8 | 雲端回合命令佇列為單一在途、先進先出；命令只有 `transform`、`submit` 兩種；`onConfirmed(round: Round, …)` 的回合不可為 `null` | `lib/sync/round-command-queue.ts:21-27`、`:175` |
| 9 | 雲端 store 以「已確認回合＋待送命令」重算畫面 | `hooks/useRemoteRoundStore.ts:265-286`（`recompute`） |
| 10 | `PUT /api/matchmaker/round` 的 `data` 不可為 `null`（`versionedWriteSchema`），無法用既有端點清除回合；`POST /reset` 會連名單與歷史一起刪 | `packages/pickball-core/src/api/round.ts:12`、`hono-pickball/src/routes/matchmaker.ts:140` |
| 11 | 版本下限：刪除回合或分槽前，須在同一個 batch 內以 `raiseVersionFloor` 提高下限 | `hono-pickball/src/matchmaker/version-floor.ts:22`、`players-repository.ts:137`（`resetMatchmaker`） |
| 12 | 守衛樣本表 16 條（`toHaveLength(16)`） | `hono-pickball/test/expected-user-guard.test.ts:62-113`、`:245` |
| 13 | `CORE_MODULES` 26 項；新增 `src` 檔而不登記，「核心模組清單與 src 實際檔案一致」會轉紅 | `packages/pickball-core/test/module-boundary.test.ts:9-36`、`:55` |
| 14 | 對戰頁的設定區草稿存在 `useState`；回合為 `null` 時設定區退回 `draft ?? 預設值` | `app/[locale]/matchmaker/page.tsx:103-104`、`lib/matchmaker/round-settings.ts`（`resolveRoundSettings`） |
| 15 | 回合控制區外層 div 以 `max-md:[&_button:not([role]):not([aria-label])]:min-h-11` 給主要按鈕 44px | `app/[locale]/matchmaker/page.tsx:288` |
| 16 | `matchStage` namespace 已登記在 `CLIENT_NAMESPACES` | `i18n/client-namespaces.ts` |
| 17 | `openspec validate --specs --strict` 為 0 ERROR／150 WARNING；本 change 10 條 delta 本文皆 ≤ 500 字（最長 479） | propose 時實測 |
| 18 | E2E `--list`：1144 tests in 53 files | `session-ops-runbook-p1-p7.md` 的 main 基線；apply 1.1 重新實測 |

**前置條件**：P0 `windows-test-compat` 已合併進 `main`（runbook 規定本批在 Windows 上依序 apply）。

### 模擬

`simulation/simulate.mjs` 以 Node resolve hook（`simulation/resolve-ts.mjs`）直接載入核心的 `createRound`／`submitScore`，數字見 proposal「Why」。重跑方式：在 repo root 執行 `node openspec/changes/session-rest-baseline/simulation/simulate.mjs`，約 18 秒；`MODULE_TYPELESS_PACKAGE_JSON` 警告無害。兩支腳本只供 propose 佐證，不屬於產品程式，apply 不需執行。

## Goals

- 每次球聚可以從公平的起點開始：一鍵把所有人的休息次數歸零，並清掉上一場的回合與計分進度。
- 中途恢復出場或新加入的人，不必等到「休息次數追上別人」才上場。
- 本機與雲端行為一致；雲端以單一原子操作完成，不留下半套狀態。

## Non-Goals

- 不改候選排序、同次數比強度與嚴格優先序（`match-allocation` 零修改）。
- 不修正「休息結算晚一輪」（Context #2），列入 Open Questions。
- 不新增「球聚」資料實體、場次日期或球聚歷史；「開新球聚」只是一個重設動作。
- 不自動遷移既有資料；不改 JSON 備份格式與 D1 schema。
- 不把設定區草稿持久化（重新整理或換裝置後回到預設，與現況「沒有回合時」相同）。

## Decisions

### Decision D1：基準規則的語意

**Choice**：

- `restBaseline(players, selfId)` 定義為：排除本人與暫停出場者後，其餘參賽者 `restCount` 的最小值；沒有時為 `null`。
- 恢復出場時套用 `max(本人, 基準)`。
- 新增時以 0 為「本人」值，結果即基準。
- 基準為 `null` 時保留本人的值，新增則為 0。
- 沒有「球聚中途」的判定，任何時刻都套用同一規則。
- 暫停出場不改 `restCount`。

**Rationale**：

- 模擬情境③：若直接設為最小值，短暫暫停的人會被「降級」，回來後先休 4 輪。只升不降才不會懲罰暫停。
- 以「出場中」的人為基準，是因為暫停者的次數不會增加，不能代表目前輪轉的位置。
- 不判定「中途」：系統沒有球聚狀態。開新球聚後大家都是 0，基準自然為 0，規則等於不起作用（情境② N=4），不需要額外狀態。

**Alternatives considered**：

- 直接取最小值：情境③ 證明會懲罰暫停，不採用。
- 取平均或中位數：會讓加入者排在一半人前面，等同插隊，違反「同次數才比強度」的公平直覺。
- 只在「開新球聚後」才套用：需要新增並同步球聚狀態，複雜度高，收益與一律套用相同。

### Decision D2：純函式放核心新模組，名單與回合 store 只做接線

**Choice**：

- 新增 `packages/pickball-core/src/matchmaker/rest-baseline.ts`，匯出 `restBaseline`、`restCountOnJoin`、`newSessionRestResets`、`canStartNewSession`。
  - `newSessionRestResets` 回傳型別沿用 `round.ts` 的 `RestSettlement`。
  - `canStartNewSession` 的 `round` 參數型別為 `Round | null`。
- `nextjs-pickball/lib/matchmaker/roster.ts` 的 `addPlayer`、`togglePlayerActive` 呼叫 `restCountOnJoin`。
- `CORE_MODULES` 補 `"matchmaker/rest-baseline"`，共 27 項。
- `candidates.ts`、`allocation.ts` 不動。

**Rationale**：

- 依 root `CLAUDE.md`「行為邏輯一律 TDD」與核心套件慣例，純邏輯放核心；前後端日後都能取用，例如後端要驗證時。
- 規則只改變 `restCount` 的**取得方式**，排序本身不變，因此不需要動 `match-allocation`。
- 若要在排序時才「虛擬提升」新人的次數，就得改排序；使用者已裁決不改排序，所以在寫入時決定值。

**Alternatives considered**：

- 放在 `roster.ts`：前端專用，後端無法共用，也不符合「純邏輯放核心」。
- 放進 `round.ts`：該檔已逾 1200 行，而且基準與回合生命週期無關。

### Decision D3：匯入路徑

**Choice**：

- **CSV 匯入套用基準**（本機與雲端）。實作上不需另外處理：`applyRosterImport` 逐列呼叫 `addPlayer`。
- **JSON 備份還原、`POST /api/import`、`POST /api/import/append` 保留原值**，維持現況，不經 `addPlayer`。

**Rationale**：

- CSV 沒有 `restCount` 欄位，語意上就是「一次新增多位參賽者」，和手動新增應一致。若 CSV 新人從 0 起算，就回到本 change 要解決的問題。
- JSON 備份與匯入攜帶完整的 `restCount`，代表「還原某個時間點的狀態」，改寫它會讓還原不忠實。
- **與 coordinator 的傾向（「匯入一律保留原值」）不同**：差異只在 CSV。因為 CSV 原本就沒有原值可保留，此處判斷 CSV 屬於「新增」。列入 Open Questions Q2 待確認。

**Alternatives considered**：

- CSV 也保留為 0：要在 `applyRosterImport` 繞過 `addPlayer` 或加旗標，增加分支，使用者結果反而較差。

### Decision D4：開新球聚的清除範圍

**Choice**：

清除：

- 目前回合。計時存在回合內，重複迴避依據（`seenSignatures`）也來自上一輪回合，都隨回合消失；下一輪 `previousRound` 為 `null`，視為首輪、不結算。
- 所有場次分槽：本機 `scoreboard:matches:v1`，雲端分槽表。
- 所有參賽者的 `restCount`，含暫停出場者。

保留：

- `rating`、`gamesPlayed`、`isActive`。
- 歷史紀錄。
- 獨立計分板 `scoreboard:current:v1`。
- 設定區的本輪設定：對戰方式、場地數、目標分數、計分方式、計時長度。開新球聚前，對戰頁把 `resolveRoundSettings(draft, round)` 存成草稿，只存在於目前頁面。

進行中（`scoring`）場次的處理：

- 進行中場次與尚未送出的計分進度會被丟棄，確認框文案明示此點。
- 已完成場次早已寫入歷史，不受影響。

**Rationale**：

- 「新的一場球聚」通常是隔天或隔週，上一場的回合沒有保留價值；若留下，下一輪仍會以舊回合做重複迴避與結算，違背「重新開始」。
- 強度分數與出場數是跨球聚的長期資料。
- 設定沿用：同一群人通常用同樣的場地數與賽制，每次重選是多餘操作。
- 不新增儲存 key：符合 `match-stage`「本輪設定跟隨目前回合」的 SHALL NOT。

**Alternatives considered**：

- 只歸零、不清回合：下一輪仍會依舊回合結算，產生「歸零後又 +1」的怪異結果。
- 連歷史一起清：那是「重置名單」的職責，已有入口。

### Decision D5：雲端以新端點 `POST /api/matchmaker/new-session` 原子完成

**Choice**：

- 新增一個無 body 的端點，掛在既有 matchmaker sub-app 內，自動受 `localAuth`、`requireSession`、`requireExpectedUser` 保護。
- 實作為 `hono-pickball/src/matchmaker/round-repository.ts` 新增 `startNewSession(db, userId)`，單一 `db.batch()` 共 4 條：
  1. `raiseVersionFloor`：子查詢為本人回合與分槽的 version，與 `resetMatchmaker` 同款寫法。
  2. `DELETE matchmaker_match_slots WHERE user_id = ?`。
  3. `DELETE matchmaker_round WHERE user_id = ?`。
  4. `UPDATE matchmaker_players SET data = json_set(data, '$.restCount', 0), version = version + 1, updated_at = ? WHERE user_id = ? RETURNING *`，依 `sort_order`、`rowid` 排序後回傳。
- 回應 `200 { players: [{ data, version }] }`，schema 為 `@pickball/core/api/round` 新增的 `NewSessionResponseSchema`（`z.object({ players: z.array(versionedItemSchema(PlayerSchema)) })`）。
- 不需要的機制：
  - **無整批守衛**：沒有版本或存在性前提，不屬於「後端多表寫入以單一 batch 與整批守衛完成」的條件式寫入。
  - **無 body 上限**：沒有 body。
  - **無筆數上限**：只更新本人既有的列，筆數由伺服器決定。
  - **無 D1 migration**。

**Rationale**：

- 既有端點組不出這個操作：`PUT /round` 不能送 `null`，`POST /reset` 會刪名單與歷史，逐位 `PUT /players/:id` 又不是原子操作。
- 為什麼**所有**參賽者都要 `version + 1`（含原本就是 0 者）：上一輪的休息結算是在回合 PUT 成功後，才以逐位 `PUT /players/:id` 寫入（`afterCommit`）。這些請求可能晚於開新球聚到達，若版本不變，就會把剛歸零的值蓋回 `+1`。統一遞增後，晚到的舊版本寫入一律 409，名單 store 重新載入後即為歸零值。
- `json_set` 在 SQL 端改值，不必先讀後寫，避免兩次呼叫之間被其他裝置插隊。
- 無條件執行（不帶回合版本）：開新球聚的意圖就是「不管現在是什麼都清掉」，與 `/reset` 一致。帶版本只會讓使用者在多裝置情境下多按一次。
- 回應帶回名單：前端可直接以伺服器值更新，比照「送出比分回傳 `players`」的既有模式，少一次 GET。

**Alternatives considered**：

- 擴充 `PUT /round` 允許 `null`：改動既有契約，影響回合同步所有路徑，風險大。
- 前端先 `PUT /round` 再逐位 `PUT /players`：非原子，中途失敗會留下「回合清了、次數沒歸零」的半套狀態。
- 端點命名：考慮過 `/round/reset`（容易與「重設／再排」混淆）、`/session/new`（與登入 session 混淆）。最後採 `/new-session`，與 `/reset` 同層，動詞片語與 UI 一致。

### Decision D6：前端雲端流程走回合命令佇列

**Choice**：

`RoundCommand` 新增 `{ kind: "newSession"; send: () => Promise<RequestResult<NewSessionResponse>>; onCommitted: (response) => void }`。

- **命令自帶送出函式與成功回呼**：`createRoundCommandQueue` 的參數不變，既有 `round-command-queue.test.ts` 的 helper 因此不必改。
- **`flush` 遇到 `newSession`**：單獨送出（不與 transform 合併）。成功時先設 `confirmed = { round: null, version: 0 }`，再呼叫 `onCommitted`；失敗、409、401 沿用既有的 `finish`。
- **`useRemoteRoundStore.recompute`**：遇到 `newSession` 時把預測回合設為 `null`。
- **`startNewSession()`**：佇列為 `null` 時不動作。否則排入命令，其 `onCommitted` 依序：
  1. `setSlots([])`。
  2. `applyRemotePlayers(response.players)`。
  3. 以回應更新 `playersRef`（比照 `handleSubmitted`）。
  4. `recompute()`。
- **409**：沿用 `handleEvent("conflict")` 的 `load(true)`，重新載入回合、分槽，並 `reloadRemotePlayers()`。
- `lib/sync/round-api.ts` 新增 `startRemoteNewSession(expectedUserId)`：`requestJson("POST", "/api/matchmaker/new-session", { schema: NewSessionResponseSchema, expectedUserId })`，不帶 body。

**Rationale**：

- 先進先出可保證在途的回合 PUT 或比分送出先完成，開新球聚不會被晚到的回合 PUT「復活」。
- 之後排入的「產生本輪」以 `null` 為基礎、版本 0 送出，與伺服器狀態一致。
- 重試安全：同一請求重送只會再歸零一次、再遞增一次版本，結果相同。
- 跨分頁與跨裝置：其他裝置持舊回合版本的寫入會 409，重新載入後看到空回合。名單由 `applyRemotePlayers` 更新；有參賽者正在寫入時，`apply` 會改為整份重新載入（既有行為）。

**Alternatives considered**：

- 在 store 內直接呼叫 API、不經佇列：必須自行等待在途命令，並處理與後續命令的順序，重複佇列已有的邏輯。
- 為佇列新增 `onNewSession` 建立參數：既有測試 helper 必須跟著改，違反「既有測試檔盡量不改」。

### Decision D7：UI 入口、停用與文案

**Choice**：

- **元件**：新增 `components/matchmaker/NewSessionDialog.tsx`（client），props 為 `{ disabled: boolean; onConfirm: () => void }`。結構比照 `ResetRosterDialog`：
  - `AlertDialogTrigger asChild` 包 `variant="outline"` 的 `Button`。
  - 確認鈕為 `variant="destructive"`。
  - 停用時在按鈕下方顯示 `disabledHint`，並以 `aria-describedby` 連到按鈕。
- **對戰頁**：在回合控制區外層 div 之後，新增一個同款外層 div（`data-print="hide"`，同一個 `max-md:[&_button:not([role]):not([aria-label])]:min-h-11` 選擇器）。
  - `disabled` 以 `!canStartNewSession(players, round)` 計算。
  - `onConfirm` 依序執行 `setDraft(settings)`、清除頁面上的 `roundError`／`submitError`／`swapError`、`startNewSession()`。
- **不改 `RoundControls.tsx`**：避免動到其既有測試。
- **文案**：放在 `matchStage.newSession`，見下方「使用者可見文案」。

**Rationale**：

- 放在對戰頁：開新球聚影響回合與休息次數，兩者都在對戰頁呈現。
- 有無回合都要顯示：主要使用情境是「上週留下的休息次數」，此時正好沒有回合。
- 停用加說明而不是隱藏：使用者知道入口在哪，也知道為什麼現在按不了，符合 `match-stage`「不可靜默無反應」的精神。

**Alternatives considered**：

- 放在名單頁「重置名單」旁：兩個破壞性動作並排，容易誤按；名單頁也看不到回合。
- 放進 `RoundControls`：需要修改其 props 與既有測試。

### Decision D8：不新增錯誤碼與失敗結果

**Choice**：`startNewSession(): void`。本機模式不可能失敗。雲端模式的失敗以既有同步狀態（`retrying`／`conflict`／`rejected`）呈現，不新增核心錯誤碼、`roundStore` 訊息或 `CoreErrorCode`。

**Rationale**：核心函式只回傳資料、沒有失敗分支；雲端失敗已有完整的同步提示（`SyncStatusNotice`），另設一套訊息會重複。

### Decision D9：部署順序與過渡狀態

**Choice**：先部署 hono-pickball，再部署 nextjs-pickball（root `CLAUDE.md` 既有規則）。

| 狀態 | 行為 | 安全性 |
|---|---|---|
| 新後端＋舊前端 | 新端點無人呼叫；基準規則是前端行為，尚未生效 | 與現況相同 |
| 舊後端＋新前端（順序弄反） | 雲端按「開新球聚」收到 404 → `rejected`，佇列停止並顯示既有的「已拒絕」同步提示；資料不變。本機模式與基準規則不受影響 | 不損壞資料，功能暫時不可用 |

### Decision D10：TDD 分層

真紅燈（寫完測試在 shell 看到失敗，原因須為「功能不存在」）：

| task | 測試 | 預期紅燈 |
|---|---|---|
| 2.1 | `packages/pickball-core/test/matchmaker/rest-baseline.test.ts`（6 it）、`test/api/new-session.test.ts`（1 it） | 前者 suite 因 `../../src/matchmaker/rest-baseline` 模組解析失敗（0 個 it 執行）；後者 1 failed（`NewSessionResponseSchema` 為 `undefined`）。tsc 有 TS2307／TS2305 |
| 3.1 | `lib/matchmaker/roster.rest-baseline.test.ts`（5 it）、`hooks/useRemoteRosterStore.rest-baseline.test.tsx`（1 it） | 4 failed／2 passed。通過的 2 個為 regression guard（「名單只有暫停出場者…為 0」「…本人較高則保留」），失敗皆為 `restCount` 斷言 |
| 4.1 | `hono-pickball/test/matchmaker-new-session.test.ts`（4 it）＋既有 `expected-user-guard.test.ts` 補樣本、16 改為 17 | 新檔 4 failed（端點不存在，回 404）；守衛檔至少「列舉出的使用者資料路由恰與守衛樣本表一致」失敗。其餘守衛 it 對新樣本的結果以實測記錄：sub-app 的 `use("*")` 可能在 404 之前先回 401，因此可能仍為綠燈 |
| 5.1 | `lib/sync/round-api.new-session.test.ts`（1 it）、`lib/sync/round-command-queue.new-session.test.ts`（3 it） | 4 failed（`startRemoteNewSession` 不存在；佇列不認得 `newSession`）。tsc 有 TS2305／TS2322 |
| 6.1 | `hooks/useRoundStore.new-session.test.tsx`（2 it）、`hooks/useRemoteRoundStore.new-session.test.tsx`（2 it） | 4 failed（`startNewSession is not a function`）。tsc 有 TS2339 |
| 7.1 | `components/matchmaker/NewSessionDialog.test.tsx`（2 it）、`NewSessionDialog.en.test.tsx`（1 it）、`app/[locale]/matchmaker/page.new-session.test.tsx`（1 it） | 兩個元件測試檔 suite 因模組解析失敗；頁面測試 1 failed（找不到開新球聚按鈕）。tsc 有 TS2307 |

帶型別錯誤的 RED（2.1、5.1、6.1、7.1）MUST 與其 GREEN 在同一次派工內連續完成：主 repo 的 Stop hook 會擋 tsc 紅燈。3.1、4.1 的 RED 不引入前端型別錯誤；4.1 的後端測試型別以 `pnpm --filter ./hono-pickball typecheck` 檢查。

E2E（§8）在實作期間只撰寫、不執行。文件（§9）不適用 TDD。

## 使用者可見文案

新增 `matchStage.newSession` 六個 key（zh-TW 為 key 的唯一定義，en 同 key、無 ICU 參數）：

| key | zh-TW | en |
|---|---|---|
| `trigger` | 開新球聚 | Start new session |
| `disabledHint` | 目前沒有回合，所有參賽者的休息次數也都是 0，不需要開新球聚。 | There's no round in progress and every player's rest count is already 0, so there's nothing to reset. |
| `title` | 開新球聚 | Start a new session |
| `description` | 所有參賽者（含暫停出場者）的休息次數將歸零，並清除目前回合、計時與尚未送出的計分進度。強度分數、出場數與歷史紀錄保留不變。此操作無法復原。 | Every player's rest count, including players sitting out, resets to 0, and the current round, timer, and any unsubmitted scoring progress are cleared. Ratings, games played, and match history are kept. This can't be undone. |
| `cancel` | 取消 | Cancel |
| `confirm` | 確定開新球聚 | Start new session |

- 不新增 namespace，`CLIENT_NAMESPACES` 不變。
- 不新增寫死漢字允許清單項目。
- 元件與 E2E 文案一律取自翻譯檔。

### 新增翻譯用語

合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」：

| 中文 | English | 備註 |
|---|---|---|
| 球聚 | session | 一次聚會打球的時段；與登入 session 無關，UI 只出現在 Start new session／Start a new session |
| 開新球聚 | Start new session | 動作按鈕；確認框標題為 Start a new session |
| 休息次數 | rest count | 敘述用；休息名單的既有「Rested # times」不變 |

## 既有測試檔變動清單

| 檔案 | 變動 | 理由 | task |
|---|---|---|---|
| `packages/pickball-core/test/module-boundary.test.ts` | `CORE_MODULES` 加 `"matchmaker/rest-baseline"`（26 → 27 項），不增刪 it | 新增 `src` 檔後，「核心模組清單與 src 實際檔案一致」必須同步（核心 `CLAUDE.md`「新增模組」） | 2.2 |
| `hono-pickball/test/expected-user-guard.test.ts` | `SAMPLES` 補 `"POST /api/matchmaker/new-session"`（排在 `reset` 之前，理由同該檔第 112 行註解：會清資料的樣本排後面，但 `reset` 要在最後），`toHaveLength(16)` 改為 `17`，不增刪 it | 新端點是使用者資料路由，該檔明訂「新增端點必須同時補樣本」 | 4.1（RED） |

其餘既有測試檔**一個都不改**。以下為已查證「預期不改即綠」的檔案，轉紅時停下回報：

- `lib/matchmaker/roster.test.ts`：新增測試用空名單；切換測試只有單一參賽者，基準為 `null`。
- `lib/matchmaker/roster-csv.test.ts:676`：以空名單匯入，斷言 `restCount` 為 0 仍成立。
- `hooks/useRosterStore*.test.tsx`、`hooks/useRemoteRosterStore.test.tsx:208`：切換的是出場中改為暫停，或單一參賽者。
- `lib/sync/round-command-queue.test.ts`：佇列建立參數不變。
- `hooks/useRoundStore.test.tsx`、`hooks/useRemoteRoundStore.test.tsx`。
- `app/[locale]/matchmaker/page.errors.test.tsx`：其 `useRoundStore` 替身沒有 `startNewSession`。開新球聚元件只在確認時呼叫它，替身未型別化，不影響型別檢查。
- E2E：
  - `grep -rn "逐字相同" nextjs-pickball/tests/e2e` 命中 `locale-switcher.spec.ts:240,249`、`player-stats.spec.ts:70,590`、`visual-export.spec.ts:481`。三者都不新增或恢復參賽者，也不開新球聚，序列化結果不變。
  - 種子名單的 `restCount` 全為 0，或只經休息結算累加（`user-data/round-sync.spec.ts:528`）。
  - `match-stage.spec.ts:562,598` 只做「設為暫停」。

## Risks / Trade-offs

- [Risk] 恢復出場或新加入者在休息名單顯示的「休息 N 次」是基準值，不是實際休息次數，使用者可能疑惑。→ Mitigation：維持既有文案，不另加說明（與既有「休息次數是輪轉依據」的心智模型一致）。是否改稱「休息額度」列 Open Questions Q3。
- [Risk] 跨裝置同時操作時，兩台各自依本機看到的名單計算基準，可能有一輪的差異。→ Mitigation：結果仍在「只升不降」範圍內，最壞情況等同現行規則；下一次結算後自然收斂。
- [Risk] 開新球聚會丟棄進行中場次的計分進度。→ Mitigation：確認框明示；已完成場次早已入歷史。
- [Risk] 雲端開新球聚遞增所有參賽者版本，另一台裝置正在編輯的參賽者會收到 409 並重新載入，編輯內容需重做。→ Mitigation：這是避免晚到結算覆蓋歸零值的必要代價（D5）；發生機率低（開新球聚通常在球聚開始前）。
- [Risk] 設定區草稿只存在於目前頁面，重新整理或其他裝置看到的是預設值。→ Mitigation：與現況「沒有回合時」相同；持久化需新增儲存 key，違反既有 spec，不在本 change。
- [Risk] 雲端開新球聚等待回應期間新增或恢復出場的參賽者，基準仍讀未歸零名單；新增者的建立 PUT 若比 new-session 晚到，會帶舊基準（恢復出場則因版本遞增得 409 後重載，無此問題）。→ Mitigation：機率低（等待回應通常不到一秒）；影響僅為下一輪優先上場。
- [Trade-off] 休息結算晚一輪的既有行為仍在，基準規則下仍可能等 3～4 輪（情境② N=12、R=2.2）。→ 列 Open Questions Q1，另案處理。

## Migration Plan

- 無資料搬移、無 D1 migration、無遠端資源變更。既有 `restCount` 原樣保留，使用者第一次按「開新球聚」或恢復出場、新增時才套用新規則。
- 部署：先 hono-pickball 後 nextjs-pickball（D9）。
- 回滾：前端回滾後新端點無人呼叫；後端回滾前須先回滾前端，否則雲端開新球聚會 404（不損壞資料）。

## Open Questions

> **coordinator 裁定（2026-12-10）**：Q2 採本 design（CSV 匯入的新參賽者套用基準）。雲端開新球聚遞增所有參賽者版本、另一裝置編輯中會收到 409 重新載入：接受。設定沿用只在當前頁面有效：列為已知限制。Q1、Q3 列入 runbook「後續候選」，不在本 change 處理。Q4 依使用者裁決不改。

- **Q1（建議另開 change）休息結算晚一輪**：第 N 輪選人看不到第 N-1 輪的休息，同一組人連休兩輪（情境⑤：第 1、2 輪皆由 P9～P12 休息，第 3、4 輪皆由 P5～P8 休息）。修正需要改 `createRound` 的結算時機，屬於 `round-lifecycle`「休息次數於產生新一輪時結算」的語意變更，不在本 change 範圍。
- **Q2（需使用者確認）CSV 匯入是否套用基準**：本 design 判定 CSV 屬於「新增」而套用（D3），與 coordinator 傾向的「匯入一律保留原值」不同。若改為不套用，需在 `applyRosterImport` 繞過基準，並刪除 delta 的「CSV 匯入的新參賽者…」Scenario 與對應 it。
- **Q3（可延後）休息次數的呈現**：基準值會出現在休息名單的「休息 N 次」。若要改稱「休息額度」或隱藏數字，屬於另一個文案 change。
- **Q4（可延後）同分時比強度的 tie-break**：使用者已裁決不改。模擬顯示同次數時強度高者先上，低強度新人在基準規則下仍可能多等 1～3 輪（情境② R=2.2 的列），記錄供日後參考。

### apply 1.2 查證結果（2026-12-12，分支起點 `main@361cbbd4`）

- ① `git diff f517fda4 main --stat` 對 proposal Impact 所列產品檔與四份主 spec（`player-roster`、`round-lifecycle`、`match-stage`、`user-data-sync`）無輸出；`packages`、`hono-pickball` 僅 P0 的 `vitest.config.ts`（`testTimeout`）、`seed-test-account.ts` 與兩份 `CLAUDE.md` 各 +1 行，不影響 design Context 的行號與結構，9.1／9.2 的文字改動不衝突。
- ③ `rest-baseline.ts`、`NewSessionDialog.tsx` 皆不存在。
- ④ `openspec validate session-rest-baseline --strict` valid。
- 環境差異：Linux 容器，artifact 內 Windows 路徑、`netstat`／PowerShell 讀成 `lsof`／`ps`；巢狀 leader 無 Agent 工具，coordinator 兼 leader 直派 Implementer（sonnet）／Stage 1（sonnet）／Stage 2、Final（opus），皆 effort high；C 組 RED 以 `hono-test-writer` agent type。

## apply 偏離紀錄

- **審查合併**：A～G 七組以一次 Stage 1（sonnet）與一次 Stage 2（opus）合併審查，未逐組審查；Stage 1 PASS，Stage 2 CHANGES_REQUESTED（1 項必須修）。
- **5.1 紅燈型態**：佇列測試的紅燈有一項是 `flush` 遇未知命令種類的無限迴圈（vitest 卡住），另一項為 `startRemoteNewSession is not a function` 乾淨失敗；兩者都是「功能尚未實作」的真紅燈。
- **`notReady()` 守衛**：雲端 `startNewSession` 以 `notReady()` 擋下（比「佇列為 null 才 no-op」嚴格），無專屬測試。
- **頁面測試計時**：頁面測試用 20 分鐘而非 delta 寫的 12 分鐘（核心 schema 只接受 10／15／20）；delta 的「12 分鐘」為筆誤，不影響行為。
- **Stage 2 必須修（已修）**：雲端開新球聚送出到成功之間，`generateRound` 以歸零名單選人（真紅燈：`useRemoteRoundStore.new-session.test.tsx` 最末一個 it）；同時 `flush` 對未知命令種類改為型別 `never` 窮盡檢查並於執行期丟棄，避免 `splice(0, 0)` 無限迴圈；`onConfirmed` 註解更正。
- **已知限制（接受）**：
  - 開新球聚等待回應期間新增或恢復出場的參賽者，基準仍讀未歸零名單；新增者的 PUT 若比 new-session 晚到，會帶舊基準。機率低，列入 Risks。
  - 雲端開新球聚被 `rejected`（例如舊後端 404，見 D9）後，畫面維持預測的「沒有回合」直到下一次重載；與既有 transform 命令相同的模式，非本 change 引入。
  - `NewSessionDialog` 的 trigger 停用時 `aria-describedby` 無法經鍵盤聚焦朗讀；說明文字本身可見。
  - E2E 雲端同步點以「休息次數總和大於種入值」判定，未實跑，留待 gate 觀察。
