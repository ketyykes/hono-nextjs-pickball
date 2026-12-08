# Design: add-round-scoring-mode

## Context

前提：`add-rally-scoring-mode` 已合併封存。屆時計分板狀態已有 `scoringMode`（`ScoringModeSchema`，`"sideOut"`／`"rally"`，預設 `"sideOut"`）、`MatchSettings.scoringMode`、`createInitialState({ scoringMode })`、reducer 在綁定場次忽略 `SET_SCORING_MODE`、`TeamPanel` 名稱行在落地得分制顯示「落地 N 分制」、`ScoreboardSetup` 已有 `scoringMode` prop 與測試檔 `ScoreboardSetup.test.tsx`。

回合側現況（`main@2d891585`，propose 時讀碼確認；apply 1.2 以分支起點重新核對）：

| 項目 | 位置 | 現況 |
|---|---|---|
| 回合 schema | `packages/pickball-core/src/matchmaker/round-types.ts` | `RoundSchema` 有 `targetScore`（不帶預設）與 `timer`（`.nullable().default(null)`，為既有資料相容而帶預設） |
| 產生本輪 | `packages/pickball-core/src/matchmaker/round.ts` 的 `createRound` | 輸入 `targetScore?`、`timerDurationMinutes?`，預設值落在函式層 |
| 變更設定 | 同檔 `setTargetScore`、`setTimerDuration` | 有任一場次非 `pending` 即拒絕；重排（`resetIncompleteMatches`）以 `...round` 沿用回合層欄位 |
| 鎖定判定 | `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 的 `isTargetScoreLocked` | 回傳 `{ locked }`；`RoundControls` 的目標分數與計時共用同一次呼叫的結果 |
| seed | 同檔 `buildMatchSlotSeed` | `createInitialState({ mode, targetScore, teamPlayers })`；`ensureMatchSlot` 已有條目時不覆蓋 |
| 本輪設定 | `nextjs-pickball/lib/matchmaker/round-settings.ts` | `RoundSettings` 四項；`resolveRoundSettings` 在回合存在時目標分數與計時取回合 |
| store | `nextjs-pickball/hooks/useRoundStore.ts`、`useRemoteRoundStore.ts` | `setTargetScore`、`setTimerDuration` 委派核心純函式；`generateRound(input)` 把輸入展開給 `createRound` |
| 設定 UI | `nextjs-pickball/components/matchmaker/RoundControls.tsx` | 對戰方式、場地數、目標分數、計時、產生本輪，垂直排列（`flex-col gap-4`） |
| 雲端 | `packages/pickball-core/src/api/round.ts` | 回合 GET／PUT 以 `RoundSchema` 驗證；後端回傳驗證後的輸出（含預設值） |
| 備份 | `packages/pickball-core/src/matchmaker/transfer-types.ts`、`nextjs-pickball/lib/matchmaker/backup.ts` | 備份內的回合以 `RoundSchema` 驗證 |
| 綁定計分板 | `nextjs-pickball/components/scoreboard/ScoreboardSetup.tsx` | 唯讀文字 `t("setup.roundTargetScore", { targetScore })` |

## Goals

- 主持人可在對戰頁決定這一輪用發球得分或落地得分，該輪所有場地的計分板照此計分。
- 開始計分後不可更改，並說明原因。
- 既有的本機回合、雲端回合與備份照舊是發球得分制，不需要 migration。

## Non-Goals

- 歷史紀錄、歷史 CSV、匯出圖顯示計分方式（歷史只存最終比分）。
- 積分公式依計分方式調整。
- 修正「`setup` 狀態的計分板槽不會跟著回合設定更新」（由 `align-setup-slot-with-round` 處理，見 Open Questions 1）。
- 新增核心錯誤碼。
- 手動輸入比分的驗證依計分方式改變（兩種計分方式的合法終局比分相同：達目標分數且贏 2 分）。

## Decisions

### Decision D1: 回合欄位 `scoringMode`，帶預設值

**Choice**: `round-types.ts` 新增 `RoundScoringModeSchema = z.enum(["sideOut", "rally"])`、型別 `RoundScoringMode`、`ROUND_SCORING_MODE_OPTIONS`（由 schema 的 `options` 推導）、`DEFAULT_SCORING_MODE = "sideOut" satisfies RoundScoringMode`；`RoundSchema` 新增 `scoringMode: RoundScoringModeSchema.default("sideOut")`。

**Rationale**: 與 `timer` 相同——欄位是在已有持久化資料之後才加入，不帶預設值會讓所有使用者的目前回合、雲端回合與舊備份被判為損壞。`targetScore` 不帶預設值是因為它從回合 schema 誕生時就存在，情況不同。`.default()` 只補 `undefined`，未知字串仍然失敗。不與計分板共用 schema 物件，沿用 `RoundTargetScoreSchema` 的既有慣例（兩個 capability 的執行期程式碼互不 import，值域以測試耦合）。

**Alternatives considered**:
- 不帶預設值、bump `matchmaker:round:v1`：使用者進行中的回合消失，雲端資料要 migration。
- 直接 import 計分板的 `ScoringModeSchema`：違反既有的單向相依慣例。

### Decision D2: `createRound` 與 `setScoringMode`

**Choice**:
- `CreateRoundInput` 新增 `readonly scoringMode?: RoundScoringMode`，解構預設 `DEFAULT_SCORING_MODE`，寫入回合。
- 新增 `setScoringMode(round, scoringMode)`：`round.matches.some((match) => match.status !== "pending")` 時回傳 `{ ok: false, code: SET_SCORING_MODE_FAILURE_CODE.SCORING_STARTED, message }`，否則 `{ ok: true, round: { ...round, scoringMode } }`。`message` 為「本輪已有場次開始計分，計分方式不可再更改；如需改用其他計分方式，請於產生新一輪時設定。」。**不帶 `errorCode`**。
- `resetIncompleteMatches`、`swapMatchPlayer` 不改（既以 `...round` 沿用），只加測試。

**Rationale**: 形態與 `setTargetScore` 一致。對戰頁只顯示產生本輪、重排、送出比分、換人四種操作的失敗訊息；設定類的失敗由停用的控制項與翻譯檔文案表達，這則核心訊息不會顯示給使用者，依 `packages/pickball-core/CLAUDE.md`「只給開發者看的訊息不配碼」不新增錯誤碼。新增錯誤碼會牽動 `pickball-core` 與 `i18n` 主 spec 內寫死的數量（28 個、23 條路徑）與四個同步點，超出本 change 需要。`round.ts` 已是寫死漢字允許清單的永久項目，新增中文訊息不需動清單。

**verify 補記**：`pickball-core` 主 spec「核心錯誤帶穩定錯誤碼」規定 `matchmaker/round.ts` 每條失敗結果 MUST 帶 `errorCode`，例外只列「zod refine、被呼叫端攔下的不變式例外」，不帶碼的 `setScoringMode` 與之衝突。本 change 以 `specs/pickball-core/spec.md` 的 MODIFIED 收錄該 Requirement 完整區塊（Scenario 與驗收錨點逐字保留），只把例外句擴充為「……以及畫面以停用控制項與翻譯檔文案表達、不顯示其 `message` 的設定類失敗——目前為 `setScoringMode`」；錯誤碼數量（28）與路徑數（23）不變，不新增測試。

**Alternatives considered**:
- 配 `round.scoringModeLocked`：為一則不顯示的訊息改兩份主 spec 的數量與四處測試。
- 把目標分數與計分方式合併成一個 `setRoundSettings`：改到既有的 `setTargetScore` 契約與其測試，超出範圍。

### Decision D3: 鎖定判定重用 `isTargetScoreLocked`

**Choice**: `RoundControls` 既有的 `locked`（`round !== null && isTargetScoreLocked(round, matchSlots).locked`）同時用於計分方式選擇器；不新增 `isScoringModeLocked`，也不改名。

**Rationale**: 計時已經是這樣重用。三個設定的鎖定條件相同（該輪是否已開始計分），另立函式只會製造分岔的機會。

**Alternatives considered**:
- 改名為 `isRoundSettingsLocked`：牽動 `round-lifecycle`、`match-stage` 多條既有 Requirement 與測試錨點。

### Decision D4: 本輪設定與 store

**Choice**:
- `RoundSettings` 新增 `readonly scoringMode: RoundScoringMode`；`createRoundSettings` 用 `DEFAULT_SCORING_MODE`；`resolveRoundSettings` 回合存在時 `scoringMode: round.scoringMode`，否則隨 draft。
- `useRoundStore`、`useRemoteRoundStore` 新增 `setScoringMode`，逐行比照各自的 `setTargetScore`（本機：`state.round === null` → `noActiveRound`；雲端：`notReady()` → `cloudNotReady`，成功時 `commit(result.round, replay)`）。本機 reducer 新增 action `SET_SCORING_MODE`（形狀同 `SET_TARGET_SCORE`）。
- `round-store-failure.ts` 新增 `SetScoringModeResult = WithRoundStoreFailure<Core.SetScoringModeResult>`。
- `GenerateRoundInput` 新增 `scoringMode`；`app/[locale]/matchmaker/page.tsx` 把 `settings.scoringMode` 交給 `generateRound`，並把 store 的 `setScoringMode` 傳給 `RoundControls`。

**Alternatives considered**:
- 只在產生本輪時決定、不提供回合存在後的變更入口：與目標分數不一致，選錯只能重排整輪。

### Decision D5: 選擇器 UI

**Choice**: `RoundControls.tsx` 在目標分數區塊之後新增一個區塊：標題 `t("scoringMode")`、`role="radiogroup"`（`aria-label` 同標題）、兩顆 `role="radio"` 按鈕（`ROUND_SCORING_MODE_OPTIONS.map`），`aria-checked`、roving `tabIndex`、`disabled={locked}`、`onKeyDown` 用 `nextRadioIndex`；`locked` 時顯示 `t("scoringModeLocked")`。顯示值比照目標分數：`round ? round.scoringMode : settings.scoringMode`。選項文字由列舉值對應翻譯 key（`sideOut` → `scoringSideOut`、`rally` → `scoringRally`），用明確的對照而非字串拼接。

**Rationale**: 本輪設定的其他互斥選項（對戰方式、目標分數、計時）都是 radiogroup；垂直排列的版面沒有寬度壓力。

**Alternatives considered**:
- Select 下拉（比照計分板設定列）：對戰頁同一區塊內其餘都是 radiogroup，混用兩種控制項。

### Decision D6: seed 與綁定計分板的呈現

**Choice**:
- `buildMatchSlotSeed`：`createInitialState({ mode: round.format, targetScore: round.targetScore, scoringMode: round.scoringMode, teamPlayers })`。
- `ScoreboardSetup.tsx` 綁定模式的唯讀文字：`scoringMode === "rally"` 時 `t("setup.roundTargetScoreRally", { targetScore })`，否則維持 `t("setup.roundTargetScore", …)`（if/else）。
- 隊伍面板名稱行、發球指示、字幕不需再改（`add-rally-scoring-mode` 已依 `state.scoringMode` 呈現）。

**Alternatives considered**:
- 在綁定模式另加一段唯讀的計分方式文字：設定列多一個節點，390 寬下可能多折一列。

### Decision D7: 新增文案

| key | zh-TW | en |
|---|---|---|
| `matchStage.controls.scoringMode` | 計分方式 | Scoring |
| `matchStage.controls.scoringSideOut` | 發球得分 | Side-out |
| `matchStage.controls.scoringRally` | 落地得分 | Rally |
| `matchStage.controls.scoringModeLocked` | 本輪已開始計分，計分方式不可更改。 | Scoring has started in this round, so the scoring method can't be changed. |
| `scoreboard.setup.roundTargetScoreRally` | 本輪落地 {targetScore} 分制 | Round: rally to {targetScore} |

沿用 `add-rally-scoring-mode` 已追加的術語（rally scoring、side-out scoring、scoring）；唯一的例外是鎖定原因句中的「scoring method」，列於「新增翻譯用語」（verify 補記：原寫「不新增翻譯用語」不正確）。`matchStage`、`scoreboard` 兩個 namespace 是否都已在 `CLIENT_NAMESPACES`，apply 1.2 確認。

### Decision D8: TDD 分層與型別先行

**Choice**: 與 `add-rally-scoring-mode` design D8 相同的原則（每個 commit tsc exit 0、真紅燈要真的）。
- §2 的第一個 RED 只用未標型別的回合物件與 `toMatchObject`；GREEN 一次加入 schema 欄位、常數、`createRound` 寫入欄位，以及所有因型別而必須補欄位的既有 fixture（見下表）。
- `setScoringMode`、store 入口、元件 props 尚不存在時，RED 以 `import * as roundModule` 取用再斷言函式存在、或以展開物件傳 props，避免型別錯誤；寫法由各 task 指定。
- 真紅燈與 regression guard 逐列標於 test-plan。

### Decision D9: 封存後的 spec 警告數

十條 ADDED Requirement 本文皆 ≤ 500 字（propose 量測：round-lifecycle 415、306、244、344；match-stage 339、276、318、148、192；scoreboard 262）。verify 新增的 `pickball-core` MODIFIED「核心錯誤帶穩定錯誤碼」本文由主 spec 的 432 字增為 495 字，仍 ≤ 500（該條在主 spec 原本沒有長度 WARNING，例外句因此刻意精簡、不在句內再寫 capability 互相參照；互相參照由 `round-lifecycle`「開始計分後鎖定本輪計分方式」單向承擔）。verify 第 2 輪新增的 `round-lifecycle`「登入時回合與場次分槽以雲端為準」（3104→3121 字）與 `user-data-sync`「資料來源確定前的等待中畫面」（4108 字不變）兩條 MODIFIED 在主 spec 原本就有長度 WARNING，不增加 WARNING 數。封存後 `openspec validate --specs --strict` 的 WARNING 數 MUST 不多於封存前。

## 新增翻譯用語

| 中文 | 英文 | 備註 |
|---|---|---|
| 計分方式（句中受詞） | scoring method | 避免與句首 Scoring has started 重複；設定名稱仍為 Scoring |

合併時追加到 `docs/i18n-runbook-l1-l9.md` 的「術語表」。

## 既有測試檔變動清單

**一律只補 `scoringMode: "sideOut"` 一行（`RoundSettings` 的物件同理），既有 it 的名稱與斷言不改**。理由：`Round`（z.infer 的輸出型別）與 `RoundSettings` 多了必填欄位，標了型別的 fixture 不補會 tsc 失敗。

propose 實測（2026-12-08，`/tmp` APFS 複本，只加 `RoundSchema.scoringMode`、`createRound` 寫入與 `RoundSettings.scoringMode`）：`pnpm -r exec tsc --noEmit`、核心與後端 `typecheck` 的錯誤檔案如下（括號為錯誤數）。複本已刪除。

| workspace | 檔案 |
|---|---|
| 前端 `nextjs-pickball/` | `components/matchmaker/CourtCard.test.tsx`(1)、`CourtCard.en.test.tsx`(1)、`RoundControls.test.tsx`(1)、`RoundControls.en.test.tsx`(1)、`export-scene-text.test.ts`(1)；`i18n/core-error-messages.test.ts`(1)；`lib/matchmaker/backup.test.ts`(1)、`export-scene.test.ts`(1)、`remote-transfer.test.ts`(1)、`round-settings.test.ts`(4)、`round-storage.test.ts`(1)、`round-types.test.ts`(1)、`round.test.ts`(1)、`scoreboard-binding.test.ts`(1)、`transfer-storage.test.ts`(1)；`lib/scoreboard/missing-player.test.ts`(1)；`lib/sync/local-import.test.ts`(1) |
| 後端 `hono-pickball/` | `test/helpers/matchmaker-fixtures.ts`(1) |
| 核心 `packages/pickball-core/` | `test/matchmaker/round-error-codes.test.ts`(1) |

共 19 檔。產品檔 `lib/matchmaker/round-settings.ts` 的 2 個錯誤由 GREEN 本身解決。

另有新增 it／test 的既有檔（清單見 test-plan）：`round-types.test.ts`、`round.test.ts`、`backup.test.ts`、`round-settings.test.ts`、`scoreboard-binding.test.ts`、`RoundControls.test.tsx`、`RoundControls.en.test.tsx`、`useRoundStore.test.tsx`、`useRemoteRoundStore.test.tsx`、`ScoreboardSetup.test.tsx`、`ScoreboardSetup.en.test.tsx`、`hono-pickball/test/matchmaker-round.test.ts`、`tests/e2e/specs/scoreboard-binding.spec.ts`、`tests/e2e/i18n/matchmaker-play.spec.ts`。

其他因後續 GREEN（`RoundControls` 新增必填 prop `setScoringMode`、store 介面多一個方法）而需要補傳替身的既有測試：`RoundControls.test.tsx`、`RoundControls.en.test.tsx` 的 render 輔助函式，以及替身化 `useRoundStore` 的頁面測試（例如 `app/[locale]/matchmaker/page.errors.test.tsx`）。只補替身、不改斷言；實際檔案以該 GREEN 之後的 tsc 結果為準並記入 tasks。清單與上述規則之外的既有測試需要修改時，停下回報 coordinator。

未標型別、直接寫進儲存或送 API 的種子（E2E 的回合種子等）**刻意不補**，作為舊資料相容的證據。

**合併前 gate 追記（coordinator）**：例外一檔——`tests/e2e/specs/player-stats.spec.ts` 的 `buildRound` 在 `targetScore` 後補 `scoringMode: "sideOut" as const`。該檔 test「瀏覽統計頁不改動任何持久化資料」逐字比對 `matchmaker:round:v1`，其註解明載前提是「種入的資料已經是 schema 序列化後的正規化形狀」；統計頁 hydrate 後依 `RoundSchema` 回寫，缺欄位的種子會被補上 `"scoringMode":"sideOut"` 而在五個瀏覽器 project 皆失敗（gate HEAD `fe6070b8`）。這正是向後相容的預期行為（舊資料讀回補為發球得分制），故只改 fixture 使其符合目前正規化形狀，斷言與 test 名稱不改；其餘 E2E 回合種子維持不補。

**apply 追記（B 組，leader 確認後記入）**：清單內的檔案另有下列「期望值」層級的改動，都是新增欄位或新增群組的必然結果，未削弱斷言、未改 it 名稱：
- `lib/matchmaker/round-settings.test.ts`（`bc630dc1`）：4 個既有 `toEqual` 的期望設定物件（`createRoundSettings` 預設值 1 個、`resolveRoundSettings` 3 個）各補一行 `scoringMode: "sideOut"`；另 3 個標了 `RoundSettings` 型別的物件各補一行。
- `components/matchmaker/RoundControls.test.tsx`（`99e3945a`）：「onSettingsChange 契約：對戰方式／場地數／目標分數變更皆以完整設定物件回呼」4 處與「計時變更契約：尚無回合時以完整設定物件回呼 onSettingsChange，回合存在時委派 setTimerDuration」1 處的期望設定物件各補一行 `scoringMode: "sideOut"`；`buildProps` 補 `setScoringMode` 替身（`29ffb60e`）。
- `components/matchmaker/RoundControls.en.test.tsx`（`29ffb60e`）：既有 it「英文語系下本輪設定的群組標籤、選項與操作按鈕為英文」的 radiogroup 名稱清單插入 `en.matchStage.controls.scoringMode`（位於目標分數與計時之間，依 spec「在目標分數之後」），計時群組索引由 `groups[2]` 改為 `groups[3]`；`buildProps` 補替身。這是本 change 唯一一處改動既有斷言內容（非補一行）的地方，原因是元件多了一個 radiogroup。
- 頁面測試（`app/[locale]/matchmaker/page.errors.test.tsx` 等）不需補替身，未改動。
- `hooks/useRemoteRoundStore.test.tsx`：4.4 GREEN（`6e8edbd9`）為 4.3 新增的雲端 it 補上 `onPutEcho(3)` 路由註冊（afterEach 的未預期請求檢查所需），RED 的失敗原因（`store.setScoringMode is not a function`）不受影響。
- `tests/e2e/specs/scoreboard-binding.spec.ts`（D 組，`4eff364a`）：檔內既有 helper `seedMatchSlot` 的 overrides 加選填 `scoringMode?: "sideOut" | "rally"`；帶 `"rally"` 時種入 `serverNumber: 1`、`isFirstServiceOfGame: false` 並寫入 `scoringMode`，未帶時種入的物件與原本逐欄相同，既有 test 不受影響。起因是 Stage 2 指出以第二段 `addInitScript` 改寫同一槽依賴未定義的執行順序。

**verify 追記**（新增 it 或只改註解，既有 it 的名稱與斷言不改）：
- `hooks/useRemoteRoundStore.test.tsx`（`e674704a` 新增、`8998f97d` 依 Stage 2 改寫情境）：新增 it「雲端資料尚未就緒時 setScoringMode 回傳 cloudNotReady 且不送出 PUT」（regression guard），情境為衝突重載期間（回合非 null 且未就緒），才守得住未就緒防線與不送出寫入；三張「列舉所有操作」的既有表格不改。
- `hooks/useRoundStore.test.tsx`（`e674704a`）：新增 it「已有場次完成時 setScoringMode 失敗且回合不變」（regression guard），並補匯入 `SET_SCORING_MODE_FAILURE_CODE`。
- `lib/matchmaker/scoreboard-binding.test.ts`（`d67360f3`）：只改既有「整體比對」的註解，補列 `scoringMode` 由專測把關，斷言不改。

## Risks / Trade-offs

- [Risk] `add-rally-scoring-mode` 合併後的實際介面與本設計假設不同（prop 名稱、測試檔名、翻譯 key）→ Mitigation: tasks 1.2 以分支起點逐項核對 Context 第一段的前提，不符就停下回報。
- [Risk] 前端先於後端部署，雲端回合掉了 `scoringMode`（舊後端的 zod 丟掉未知欄位，回傳驗證後的輸出）→ Mitigation: 先 `hono-pickball` 後 `nextjs-pickball`；Migration Plan 寫明。
- [Risk] `setup` 狀態的槽不跟著回合更新，主持人改了計分方式後某場仍是舊值 → Mitigation: 本 change 不修（Open Questions 1）；proposal「已知限制」告知使用者。
- [Risk] 19 個既有測試檔的機械式修改夾帶非預期變更 → Mitigation: 限定「只補一行」，Stage 1 以 `git diff -U0` 檢查這 19 檔的差異只有新增 `scoringMode` 行。
- [Risk] 英文鎖定原因較長，在 390 寬的對戰頁造成水平溢出 → Mitigation: 既有「英文對戰頁在手機寬度不溢出」E2E 與新增的英文 E2E 在 gate 執行。
- [Trade-off] 歷史紀錄看不出某場用哪種計分方式；兩種計分方式的比分分布不同，積分照舊只看勝負與比分。接受，列後續候選。

## Migration Plan

1. `add-rally-scoring-mode` 必須已部署（或與本 change 同一次 push）。
2. 合併後由使用者 push；**先確認 `hono-pickball` 部署完成，再部署 `nextjs-pickball`**。
3. 無資料庫 migration、無 storage key 或備份版本變更。
4. 回滾：還原 commit 重新部署。回滾後落地得分制的回合被舊版讀成發球得分制；已建立的落地得分制計分板槽由 `add-rally-scoring-mode` 的程式決定行為（若一併回滾，該槽同樣退回發球得分制）。

## Open Questions

1. **`setup` 狀態的計分板槽不會跟著回合設定更新**（既有行為，目標分數相同）：`ensureMatchSlot` 已有條目時原樣保留；主持人點進計分板但一球未打、回對戰頁改了本輪計分方式（此時未鎖定）、再進同一場，該場仍是舊的計分方式。修正方向是「槽仍為 `setup` 且無 history 時以新的 seed 覆寫回合層設定」，會改到 `match-stage`「場地區塊的計分板入口」的既有條文與雲端的 409 流程，使用者 2026-12-08 裁決：另開 `align-setup-slot-with-round` 一併處理目標分數與計分方式（做法為入口對齊，不改後端），於本 change 合併封存後 apply。
2. **E2E `--list` 基準與預期值重算**（apply 1.1，2026-12-08）：propose 時以 `add-rally-scoring-mode` 合併前的推算（1090）為底，寫成「完成後 1111」。該 change 在 verify 多補 1 個 E2E（×5 project），合併後的實測基準為 **1095 tests in 53 files**；本 change 的增量仍為 ＋21，完成後預期 **1116 tests in 53 files**。單元測試基準：前端 257 檔／1564、後端 29／242、核心 13／36（完成後預期 257／1587、29／244、13／36）；lint 0 errors／3 warnings。environment.md、tasks 8.1／9.2 與 test-plan「指令驗收」已依此更新。verify 修正輪新增 2 個前端 regression guard it（S1），前端預期改為 257／1589，environment.md 與 tasks 9.2 已追記。
3. **apply 1.2 查證結果與補入的 MODIFIED**（分支起點 `95150c85`）：
   - ① `openspec list` 不含 `add-rally-scoring-mode`，`changes/archive/2026-12-08-add-rally-scoring-mode/` 存在，`main` 含合併 commit `904b05bb`。
   - ② Context 第一段的前提皆成立：`ScoringModeSchema`（`packages/pickball-core/src/scoreboard/types.ts`）、`MatchSettings.scoringMode`、`createInitialState` 的 `overrides.scoringMode`、`ScoreboardSetup` 的 `scoringMode` prop、`ScoreboardSetup.test.tsx` 與 `ScoreboardSetup.en.test.tsx`、翻譯 key `scoreboard.panel.targetScoreRally`；`scoreboard.setup.roundTargetScoreRally` 與 `matchStage.controls` 的四個新 key 尚不存在。
   - ③ Context 表逐列與現況相符（`RoundSchema.targetScore` 不帶預設、`timer` 為 `.nullable().default(null)`；`createRound` 的預設值在解構層；`setTargetScore`／`setTimerDuration` 以「有任一場次非 pending」拒絕；`isTargetScoreLocked` 回傳 `{ locked }`；`buildMatchSlotSeed` 以 `createInitialState({ mode, targetScore, teamPlayers })` 建立；`RoundSettings` 四項；兩個 store 的 `setTargetScore`；`RoundControls` 的 `locked` 為單一來源；`api/round.ts` 與 `transfer-types.ts` 以 `RoundSchema` 驗證；`ScoreboardSetup` 綁定時為 `t("setup.roundTargetScore", { targetScore })`）。`matchStage`（matchmaker 路由）與 `scoreboard`（計分板路由）皆在 `CLIENT_NAMESPACES`。
   - ④ `git grep -c "seenSignatures:"` 的檔案清單涵蓋「既有測試檔變動清單」的 19 檔。
   - ⑤ `openspec validate add-round-scoring-mode --strict` valid。
   - **主 spec 計數／列舉敘述的稽核**（沿用前一個 change verify W2 的教訓）：
     - 會過時、已補 MODIFIED：`round-lifecycle`「回合資料模型」的欄位表（補 `scoringMode` 列與向後相容一段；「實作位於」依 `pickball-core`「既有規格中舊模組路徑的對照」改為 `packages/pickball-core/src/matchmaker/round-types.ts`）；`match-stage`「本輪設定跟隨目前回合」的設定列列舉「（對戰方式、場地數、目標分數、計時）」與「這兩個控制項」（改為含計分方式、「這三個控制項」）。兩者皆以主 spec 完整區塊為底（5 個與 7 個既有 Scenario 逐字保留，錨點不改），逐行比對只有上述差異（「回合資料模型」區塊尾端的分隔線 `---` 於 verify 第 3 輪 S1 補回，封存後保留）。兩條在主 spec 已是 >500 字的既有 WARNING，封存後 WARNING 數不增加（封存前 `openspec validate --specs --strict` 共 161 個 WARNING）。
     - 判定不會過時、不改：`match-stage`「本輪設定控制項的預設值與範圍」第一句「對戰方式、場地數、計時」本就不是窮舉（目標分數另有 Requirement）；「本輪設定控制項依語系呈現」的 Scenario「對戰方式、目標分數、計時三個 radiogroup」描述既有英文測試檢查的三個群組，加入第四個群組後仍為真，計分方式的英文呈現由 ADDED「計分方式選擇器依語系呈現」規範；「產生本輪與重設／再排的操作入口」的 Scenario「帶入目前的對戰方式、場地數與目標分數」本就未列計時；「對戰頁的響應式三斷點」「英文對戰頁在手機寬度不溢出」未列舉控制項；`scoreboard`「賽前設定與階段鎖定」的唯讀文字以「形如『本輪 15 分制』」舉例，發球得分制下的 Scenario（含英文「Round: play to 15」）仍成立。
       **verify 補記**：`match-stage`「場地區塊的計分板入口」（主 spec 約第 503 行）與 `scoreboard`「對戰場次綁定與失效處理」（主 spec 約第 437 行）列舉 seed 欄位時沒有 `scoringMode`；兩者為舉例式、非窮舉語氣，且 ADDED「計分板入口的 seed 帶入該輪計分方式」已明文規範並互相參照，判定不會過時、不改。
     - test-plan 補「MODIFIED Requirements」對應表（沿用既有錨點）。
     - **verify 第 2 輪補記（漏網）**：`round-lifecycle`「登入時回合與場次分槽以雲端為準」的「回傳物件 MUST 保留既有的…與七個操作」與第 3 點回合變更操作列舉（缺 `setScoringMode`），以及 `user-data-sync`「資料來源確定前的等待中畫面」中「選擇器的等待中結果」的「七個操作皆回傳 `ok: false`」，在 `useRoundStore` 介面加入第八個操作 `setScoringMode` 後過時。已補兩條 MODIFIED（新增 `specs/user-data-sync/spec.md`），以腳本自主 spec 整段複製（17 個與 23 個 Scenario 及錨點逐字保留），diff 只差三行：「七個操作（簽章不變）」→「八個操作」、第 3 點列舉於 `setTargetScore` 後加入 `setScoringMode`、「七個操作皆回傳」→「八個操作皆回傳」。兩條 Scenario 皆未寫操作數（「停用時不發回合請求」為「呼叫各操作」、等待中回合選擇器的 Scenario 只呼叫 `generateRound`），不需改措辭、不改測試。兩條在主 spec 本文分別為 3104 與 4108 字，已是既有長度 WARNING；openspec 1.17 的 change 層級長度檢查只套用 ADDED，故 change `validate --strict` 仍 0 issue，封存後 WARNING 數不增加（見「Verify 處置紀錄」第 2 輪 W2）。同節其餘敘述（例：對戰頁以 `remoteMatchSlots` 作「目標分數鎖定（`isTargetScoreLocked`）」的分槽來源）屬舉例式，計分方式共用同一鎖定判定已由 match-stage ADDED「計分方式選擇器的鎖定與變更委派」規範，判定不改。
     - **verify 補記（漏網）**：`pickball-core`「核心錯誤帶穩定錯誤碼」的「`matchmaker/round.ts` 每條失敗結果 MUST 帶 `errorCode`」與不帶碼的 `setScoringMode` 衝突，本輪稽核當時漏列；已補 MODIFIED（見 D2 verify 補記、「Verify 處置紀錄」W1）。
4. **A 組 Stage 2 的 Minor（不修，留給 Final Code Review 判斷）**：① `round.test.ts`「setScoringMode 的失敗結果不帶 errorCode」以兩個 `not.toContain` 斷言，同檔慣例偏好 `Object.keys(...).sort()` 比對完整鍵集合；② 鎖定情境的第一個 it 只測 `completed`（`scoring` 由下一個 it 間接涵蓋），`setTargetScore` 的對應測試以迴圈同時測兩種狀態；③「重排未完成場次與臨時換人時保留計分方式」位於 `describe("swapMatchPlayer")` 內；④ `DEFAULT_SCORING_MODE` 的註解未說明 `satisfies` 的用意。皆不影響行為與 spec 覆蓋。
5. **B 組的 commit 順序瑕疵（不改寫歷史，誠實記錄）**：4.2 GREEN（`bc630dc1`）讓 `RoundSettings` 多了 `scoringMode`，`RoundControls.test.tsx` 兩個既有 it（「onSettingsChange 契約…」「計時變更契約…」）的 `toEqual` 期望物件因此轉紅（leader 以 APFS 複本 checkout `bc630dc1` 實跑：2 failed／24 passed），直到 5.1 的 RED commit（`99e3945a`）才補上期望值；`bc630dc1`、`3695c8ff`、`6e8edbd9` 三個 commit 上這兩個既有 it 為紅（tsc 皆 exit 0，不影響 Stop hook）。理想做法是在 4.2 同一個 commit 補齊。分支 HEAD 全套綠燈（B 組完成時雙鎖全套 1583 passed）。
6. **C 組 Stage 2 的 Minor（不修）**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts` 既有「整體比對」測試的註解寫「除上述三個來源欄位外，其餘一律等同 createInitialState」；seed 現在多了 `scoringMode` 來源欄位，該比對仍綠是因 `makeRound` 預設 `"sideOut"` 恰等於 `createInitialState` 的預設。新增的「seed 帶入該輪的計分方式」已專門把關。修正需改既有測試的 fixture 或註解，超出「既有測試檔變動清單」的規則，留給後續 change 視需要處理。**verify 追記**：已於 verify S2 以 `d67360f3` 只改註解處理，fixture 與斷言不改。
7. **Final Code Review（opus）的 Minor**（結論 ⚠️ APPROVED WITH MINORS，無 Critical／Important）：M1 `useRemoteRoundStore.test.tsx` 三張「列舉所有操作」的表格（load-failed 不送出、`enabled: false` 不發請求、載入中 `cloudNotReady`）沒有 `setScoringMode`，因規則禁止改既有 it 斷言；程式碼與 `setTargetScore` 逐行相同，行為正確，但 round-lifecycle delta「回合 store 的計分方式入口」寫到的 `cloudNotReady` 沒有測試釘住，建議後續另開獨立 it 補 regression guard（不在本 change 補，以免動到已驗收的 ＋23 個 it 預期值）。M2 `hooks/useRoundStore.ts` 借用 `SCORING_STARTED` 的註解列舉漏了 `setScoringMode`，已修（`3e182977`，僅註解）。M3 同 Open Questions 6。M4 新 E2E 的按鈕文案（「產生本輪對戰」「進入計分板」等）沿用同檔既有的寫死字面量，計分方式相關文案已改由 `zhTW` 取；建議日後整檔一起改。M5 同 Open Questions 5。M6 同 Open Questions 4 的 ①，另有 `RoundControls.en.test.tsx` 寫死 "Side-out"／"Rally"（spec 規定的值）、方向鍵 it 直接對容器 `keyDown`（與同檔既有寫法一致）。**verify 追記**：M1 已於 verify S1 以獨立 it 補上（`e674704a`、`8998f97d`，既有表格不改）；M3 已於 verify S2 處理（`d67360f3`）。

## Verify 處置紀錄

### 第 1 輪（0 CRITICAL／1 WARNING／4 SUGGESTION，coordinator 裁決五條全部處置）

| 編號 | 等級 | 原文摘要 | 處置 |
|---|---|---|---|
| W1 | WARNING | 主 spec `pickball-core`「核心錯誤帶穩定錯誤碼」要求 `matchmaker/round.ts` 每條失敗結果 MUST 帶 `errorCode`，與刻意不帶碼的 `setScoringMode` 衝突；proposal 卻宣稱 pickball-core 不變、無 delta，封存後兩份主 spec 會衝突 | 修正（`ffbfbdd8`）：新增 `specs/pickball-core/spec.md`，MODIFIED 以腳本從主 spec 整段複製該 Requirement（4 個 Scenario 與驗收錨點逐字保留），逐行比對唯一差異為例外句，改為「只給開發者看的訊息（zod refine、被呼叫端攔下的不變式例外，以及畫面以停用控制項與翻譯檔文案表達、不顯示其 `message` 的設定類失敗——目前為 `setScoringMode`）SHALL NOT 配碼。」。與建議句的差異：拿掉句內「見 `round-lifecycle`「開始計分後鎖定本輪計分方式」」，因為該 Requirement 在主 spec 本文為 432 字、**原本沒有**長度 WARNING，照建議句會成為 530 字、封存後多一個 WARNING（違反 D9）；精簡後 495 字，以 `/tmp` 複本替換主 spec 該區塊實測 `openspec validate pickball-core --type spec --strict` 仍為 4 個 WARNING、`--specs --strict` 總數仍為 161。同步 proposal（Modified Capabilities 補 `pickball-core`、改寫「不變」敘述）、design D2／D9／Open Questions 3、test-plan MODIFIED 表一列（沿用既有錨點、不新增測試）。change 層級 `validate --strict` valid、0 issue |
| S1 | SUGGESTION | `useRemoteRoundStore.test.tsx` 三張「列舉所有操作」表沒有 `setScoringMode`，delta 本文的 `cloudNotReady` 沒有測試釘住 | 修正（`e674704a`、`8998f97d`）：既有 it 與表格不改，新增兩個 regression guard（行為已存在，加入即綠，未宣稱紅燈）：`useRemoteRoundStore.test.tsx`「雲端資料尚未就緒時 setScoringMode 回傳 cloudNotReady 且不送出 PUT」、`useRoundStore.test.tsx`「已有場次完成時 setScoringMode 失敗且回合不變」（同檔原無等義測試）。Stage 2 指出初版雲端 it 用載入中情境（回合為 null），「回合不變／不送 PUT」斷言不可能失敗、且未斷言 `code`，改寫為衝突重載情境（回合非 null 且未就緒）並補 `code`（`8998f97d`）；Stage 2 複審時在 `/tmp` 複本對實作做兩種退化（拿掉 `notReady()` 防線、未就緒仍排入寫入）確認此 it 皆會紅（審查用的退化實驗，不是本 it 的紅燈證據）。delta「回合 store 的計分方式入口」補兩個 Scenario 與驗收錨點、test-plan 補兩列、「既有測試檔變動清單」追記；前端預期測試數改為 257／1589（`9609adbc`）。單檔：`useRemoteRoundStore.test.tsx` 48 passed、`useRoundStore.test.tsx` 33 passed。審查：Stage 1（sonnet）✅ PASS；Stage 2（opus）⚠️ PASS WITH MINORS（M1、M2 已修）→ 複審 ✅ PASS |
| S2 | SUGGESTION | `scoreboard-binding.test.ts` 整體比對的註解「除上述三個來源欄位外…」在 seed 多帶 `scoringMode` 後不完整 | 修正（`d67360f3`）：只改註解為「除上述來源欄位（targetScore、mode、matchId；scoringMode 由「seed 帶入該輪的計分方式」專測，此處 makeRound 預設的 sideOut 恰等於預設值）外…」，斷言不改；單檔 36 passed；列入「既有測試檔變動清單」verify 追記、Open Questions 6 追記 |
| S3 | SUGGESTION | 主 spec `match-stage`「場地區塊的計分板入口」（約第 503 行）與 `scoreboard`「對戰場次綁定與失效處理」（約第 437 行）列舉 seed 欄位時沒有 `scoringMode` | 記錄、不改 spec（`9609adbc`）：兩者為舉例式、非窮舉語氣，ADDED「計分板入口的 seed 帶入該輪計分方式」已明文規範並互相參照；補記於 Open Questions 3「判定不會過時、不改」 |
| S4 | SUGGESTION | `en.json` `matchStage.controls.scoringModeLocked` 用了術語表沒有的「scoring method」 | 修正（`9609adbc`）：新增「新增翻譯用語」一節（計分方式（句中受詞）→ scoring method），註明合併時追加到 `docs/i18n-runbook-l1-l9.md` 的「術語表」（由 coordinator 追加，本輪未改 `docs/`）；D7「不新增翻譯用語」改為說明此唯一例外 |

文件修改另經 Spec Reviewer（sonnet）核對 ✅ PASS（W1 逐字複製與唯一差異、長度、proposal／design／test-plan 同步、禁區無改動）；其兩個 Minor（Open Questions 6 敘述過時、本節尚不存在）已於本節與 Open Questions 6、7 的 verify 追記處理。

### 第 2 輪（0 CRITICAL／2 WARNING／2 SUGGESTION，coordinator 裁決四條全部修正）

| 編號 | 等級 | 原文摘要 | 處置與 commit |
|---|---|---|---|
| W1 | WARNING | delta 的 ADDED Scenario 標題與主 spec 既有標題重名，封存後主 spec 會出現重複標題：match-stage「方向鍵導覽與 roving tabindex」（主 spec 約第 1136 行）、「本輪已開始計分時鎖定」（約第 1112 行），round-lifecycle「尚未開始計分時可更改，已開始後拒絕」（約第 122 行） | 修正（`88401080`）：只改 delta Scenario 標題為「計分方式方向鍵導覽與 roving tabindex」「本輪已開始計分時鎖定計分方式」「尚未開始計分時可改計分方式，已開始後拒絕」，驗收錨點（it 名稱）不動；test-plan Scenario 欄同步。腳本比對四份 delta 所有 ADDED Requirement 與 ADDED Scenario 標題，在對應主 spec 皆出現 0 次 |
| W2 | WARNING | 主 spec round-lifecycle「登入時回合與場次分槽以雲端為準」的「七個操作」與第 3 點回合變更操作列舉漏了 `setScoringMode`；user-data-sync「資料來源確定前的等待中畫面」中「選擇器的等待中結果」寫「七個操作皆回傳 `ok: false`」。實作行為正確，封存後主 spec 會過時 | 修正，採 (a)（`ee9f0e30`）：round-lifecycle delta 補 MODIFIED「登入時回合與場次分槽以雲端為準」，新增 `specs/user-data-sync/spec.md` 補 MODIFIED「資料來源確定前的等待中畫面」。兩條都以腳本自主 spec 整段複製（17 個與 23 個 Scenario 及錨點逐字保留），diff 只差三行（「七個操作（簽章不變）」→「八個」、第 3 點列舉加入 `setScoringMode`、「七個操作皆回傳」→「八個」）。Scenario 皆不寫操作數，不需改措辭、不改測試。採 (a) 的理由：openspec 1.17 的 change 層級長度檢查只套用 ADDED，MODIFIED 不受 500 字限制；兩條在主 spec 本文為 3104／4108 字，已是既有長度 WARNING。change `validate --strict` valid、0 issue。另以 APFS 複本 `/tmp/c2-archive-sim` 實際模擬封存：`openspec validate --specs --strict` WARNING 總數 161（與封存前相同，各 spec 數量皆不變）；match-stage、pickball-core、round-lifecycle、scoreboard、user-data-sync 以 root CLAUDE.md 的 python 計數法檢查皆無重複標題；複本已刪除。同步 proposal（Modified Capabilities 補 `user-data-sync`、「不變」清單移除它）、overview、test-plan MODIFIED 表兩列、Open Questions 3 補記、D9 |
| S1 | SUGGESTION | proposal「英文用語：沿用…不新增」與 design「新增翻譯用語」矛盾；overview capability 數量與清單過時 | 修正：proposal 改為「新增 1 個翻譯用語（計分方式〔句中受詞〕→ scoring method），見 design『新增翻譯用語』」（`6c3a5ac2`）；overview 改為 5 個 capability（含 `pickball-core` 只改例外句、`user-data-sync` 只改等待中操作計數），已併入 W2 的 commit（`ee9f0e30`） |
| S2 | SUGGESTION | tasks 9.9 沒有列出合併後要把新用語追加到術語表的步驟 | 修正（`c4910320`）：9.9 加入「合併後於 `docs/i18n-runbook-l1-l9.md`『術語表』新增 `#### C2 追加（2026-12-08 add-round-scoring-mode）`：計分方式（句中受詞）→ scoring method」，未勾選，`docs/` 由 coordinator 修改；同時把 9.9 的重複標題檢查範圍擴及 `pickball-core`、`user-data-sync`，與 W2 一致 |

文件修改另經 Spec Reviewer（sonnet）核對，五項皆 ✅ PASS：W1 無重名且錨點未動、W2 逐行 diff 只差預期三行且「八個」與 `UseRoundStoreResult` 相符、validate 0 issue、各文件一致、禁區無改動。無 Critical／Important／Minor。

### 第 3 輪

結果 0 CRITICAL／0 WARNING／1 SUGGESTION。

| 編號 | 等級 | 原文摘要 | 處置 |
|---|---|---|---|
| S1 | SUGGESTION | round-lifecycle MODIFIED「回合資料模型」少了主 spec 區塊尾端的分隔線 `---`，封存後會被刪掉（只影響排版） | 修正：delta 補回 `---`，Open Questions 3 補記（coordinator 直接修，本 commit） |
