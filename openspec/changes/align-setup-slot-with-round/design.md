# Design: align-setup-slot-with-round

## Context

前提：`add-rally-scoring-mode` 與 `add-round-scoring-mode` 皆已合併封存。屆時計分板狀態與回合都有 `scoringMode`，`buildMatchSlotSeed` 已把 `round.scoringMode` 帶進 seed，`createInitialState` 在落地得分制下 `serverNumber` 為 1、`isFirstServiceOfGame` 為 `false`，reducer 的 `settingsOf` 含 `scoringMode`。

入口現況（`main@2d891585`，propose 時讀碼確認；apply 1.2 以分支起點重新核對）：

| 項目 | 位置 | 現況 |
|---|---|---|
| 本機入口 | `nextjs-pickball/components/matchmaker/CourtCard.tsx` 的 `handleEnterScoreboard` | `ensureMatchSlot(buildMatchSlotSeed(round, match, players))` 後由 `Link` 導向 |
| `ensureMatchSlot` | `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` | 已有條目時原樣回傳（只重申 `matchId`），否則寫入 seed |
| 雲端入口 | `CourtCard.tsx` 的 `handleEnterScoreboardRemote` | `putRemoteSlot(userId, match.id, seed, 0)`；`ok` 或 `conflict` 即 `remoteNavigate`；`unauthorized` 時 `session.refresh()`；其餘顯示 `matchStage.court.scoreboardFailed` |
| 分槽 API | `nextjs-pickball/lib/sync/round-api.ts` | `fetchRemoteSlot(userId, matchId)` 回 `{ data, version }`（不存在時 `data: null`、`version: 0`）；`putRemoteSlot(userId, matchId, slot, version)`；結果種類 `ok`／`conflict`／`unauthorized`／`rejected`／`failed` |
| 後端寫入 | `hono-pickball/src/matchmaker/slots-repository.ts` 的 `putSlot` | version 0 只在「場次屬於目前回合且未完成、且尚無該列」時建立，否則回 409；version > 0 為樂觀鎖更新 |
| 鎖定判定 | `scoreboard-binding.ts` 的 `isTargetScoreLocked` | 本輪場次的槽 `status !== "setup"` 即鎖定 |
| 綁定模式可調整的設定 | `nextjs-pickball/components/scoreboard/ScoreboardSetup.tsx` | 只有先發球方（對戰方式下拉不渲染、目標分數為唯讀文字） |
| 重置 | `packages/pickball-core/src/scoreboard/reducer.ts` 的 `RESET` | `createInitialState(settingsOf(state))`：以該狀態的賽前設定重建初始狀態 |
| 計分板頁的雲端槽 | `nextjs-pickball/hooks/useRemoteMatchSlotStore.ts` | 寫入回 409 時重新 GET 並 `HYDRATE`，狀態為 `conflict` |
| 回合可在建立後變更的設定 | `packages/pickball-core/src/matchmaker/round.ts` | `targetScore`、`scoringMode`、`timer`；對戰方式（`format`）建立後不變，`timer` 不存在於槽 |

問題：槽為 `setup` 時本輪設定未鎖定、可以改，但改了之後沒有任何機制更新該槽。

## Goals

- 從對戰頁進入計分板時，未開打的槽採用本輪目前的目標分數與計分方式。
- 已開打的槽完全不受影響。
- 本機與雲端共用同一個判定與重建函式。

## Non-Goals

- 已開著的計分板頁（另一台裝置、另一個分頁）即時跟著本輪設定更新。
- 不經入口（瀏覽器下一頁、直接輸入網址）回到計分板頁時的對齊。
- 變更設定的當下就改寫所有 `setup` 槽（見 Decision D1 的替代方案）。
- 對齊球員顯示資訊（名單改名後槽內的姓名）。
- 後端或核心套件的任何變更。

## Decisions

### Decision D1: 在入口對齊，不在變更設定時對齊

**Choice**: 對齊發生在「從對戰頁按下進入計分板」的當下：本機在 `ensureMatchSlot` 內，雲端在建立分槽回 409 之後。

**Rationale**: 使用者回報的情境就是「再進同一場時仍是舊設定」。單一裝置上，改本輪設定必須在對戰頁，回到計分板必經入口，入口對齊即可涵蓋。入口本來就會讀寫該槽，改動集中在既有的一個函式與一個事件處理。

**Alternatives considered**:
- 變更設定成功後改寫本輪所有 `setup` 槽：本機要讓對戰頁的槽狀態跟著更新；雲端要在回合 PUT 之外逐槽帶版本 PUT，回合成功而某個槽失敗時仍然不一致，最後還是需要入口對齊當保底。
- 只要有槽存在就鎖定本輪設定：誤觸一次入口就永久鎖死（沒有刪除 `setup` 槽的手段），`round-lifecycle`「開始計分後鎖定本輪目標分數」已明文排除。
- 計分板頁開打前反查回合：違反「計分板不反查 `matchmaker:round:v1`」的既有單向相依。

### Decision D2: 純函式 `alignSetupSlot`

**Choice**: `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 新增並匯出：

```ts
export function alignSetupSlot(
	existing: ScoreboardState,
	seed: ScoreboardState & { matchId: string },
): (ScoreboardState & { matchId: string }) | null
```

- `existing.status !== "setup"` → `null`。
- `existing.targetScore === seed.targetScore && existing.scoringMode === seed.scoringMode` → `null`。
- 否則回傳 `{ ...scoreboardReducer({ ...existing, targetScore: seed.targetScore, scoringMode: seed.scoringMode }, { type: "RESET" }), matchId: seed.matchId }`。

**Rationale**:
- 「尚未開打」用 `status === "setup"`，與 `isTargetScoreLocked` 判定「尚未開始」的條件相同：本輪設定能改的範圍恰好等於槽能被對齊的範圍。`setup` 的槽 history 必為空（第一球就離開 `setup`，UNDO 到零球會重建為 `setup`），不另判 history。
- 只對齊 `targetScore` 與 `scoringMode`：回合建立後能變、且存在於槽的設定只有這兩項。
- 以 `RESET` 重建而非直接展開覆寫：`serverNumber` 與 `isFirstServiceOfGame` 由對戰方式與計分方式推導，只改欄位會留下「落地得分制卻是 2 號發球員」的狀態。`RESET` 以該狀態的全部賽前設定重建，先發球方、球員顯示資訊、場地編號自然保留，日後新增賽前設定也不必回頭改這裡。
- 回傳 `null` 表示不需寫入，讓本機與雲端都能省掉不必要的寫入。

**Alternatives considered**:
- 匯出核心 reducer 的 `settingsOf` 後呼叫 `createInitialState`：要改核心套件的公開介面，效果與 `RESET` 相同。
- 在本檔逐欄列出賽前設定再呼叫 `createInitialState`：日後新增賽前設定時會漏掉，且型別檢查抓不到（參數是 `Partial`）。
- 未開打就整個以 seed 取代：會丟掉使用者選過的先發球方。

### Decision D3: 本機 `ensureMatchSlot`

**Choice**: 已有條目時先呼叫 `alignSetupSlot(existing, seed)`：非 `null` 就 `writeMatchSlot(aligned)` 並回傳；`null` 則維持現行的原樣回傳。函式的 JSDoc 改寫為新的規則。簽章不變，`CourtCard` 的本機入口不需修改。

### Decision D4: 雲端 `ensureRemoteMatchSlot`

**Choice**: 新檔 `nextjs-pickball/lib/matchmaker/remote-slot-entry.ts`：

```ts
export type RemoteSlotEntryResult = "ready" | "unauthorized" | "failed";
export async function ensureRemoteMatchSlot(
	userId: string,
	seed: ScoreboardState & { matchId: string },
): Promise<RemoteSlotEntryResult>
```

| 步驟 | 結果 | 回傳 |
|---|---|---|
| ① `putRemoteSlot(userId, seed.matchId, seed, 0)` | `ok` | `ready` |
| | `unauthorized` | `unauthorized` |
| | `rejected`、`failed` | `failed` |
| | `conflict` | 進 ② |
| ② `fetchRemoteSlot(userId, seed.matchId)` | `unauthorized` | `unauthorized` |
| | 非 `ok` 或 `value` 為 `undefined` | `failed` |
| | `data === null` | `ready`（場次已完成或被重排，由計分板頁顯示失效說明，與現況相同） |
| | `alignSetupSlot(data, seed) === null` | `ready` |
| | 需對齊 | 進 ③ |
| ③ `putRemoteSlot(userId, seed.matchId, aligned, version)` | `ok`、`conflict` | `ready` |
| | `unauthorized` | `unauthorized` |
| | `rejected`、`failed` | `failed` |

`CourtCard.handleEnterScoreboardRemote` 改為呼叫它：`ready` → `remoteNavigate`；`unauthorized` → `session.refresh()` 並顯示 `scoreboardFailed`；`failed` → 顯示 `scoreboardFailed`。連點保護（`enteringRef`）、`userId === null` 的處理不變。

**Rationale**:
- 抽成獨立函式：三段請求的分支放在元件內難以測試，抽出後可用 round-api 的替身逐一覆蓋。放在 `lib/matchmaker/`（與 `remote-transfer.ts` 同層）是因為它依賴 `alignSetupSlot`。
- 409 後一律 GET，不以對戰頁手上的 `matchSlot` 判斷：那份資料是頁面載入時的快照且不含版本。
- ③ 回 409 視為 `ready`：代表另一台裝置剛寫入該槽（多半是開打了），導向後計分板頁會載入最新狀態，不該擋住主持人。
- ② 失敗時不導向：靜默用舊設定進入正是要消除的問題；此時計分板頁自己的 GET 多半也會失敗，停在對戰頁提示較誠實。

**Alternatives considered**:
- GET 失敗時仍導向（維持「409 即導向」）：設定不一致時沒有任何提示。
- 新增後端端點一次完成「建立或對齊」：要改後端與 API 契約，超出需要。

### Decision D5: TDD 分層

**Choice**:
- §2（本機）：對齊與保留兩個 it 為真紅燈（現況原樣回傳）；「設定相同時不重寫」為 regression guard；`alignSetupSlot` 的 it 以 `import * as` 取用後轉型，函式不存在時為執行期 TypeError。
- §3（雲端流程）：測試檔要 import 新模組，RED commit 同時加入**只有型別與簽章的骨架**（函式本體 `return Promise.reject(new Error("not implemented"))`），讓 tsc exit 0；六個 it 的失敗原因是行為不存在（promise 被拒絕）。骨架不含任何分支邏輯。
- §4（元件）：兩個 it 為真紅燈（現況 409 直接導向、只有一次 PUT）。`CourtCard.test.tsx` 既有的 `vi.mock("@/lib/sync/round-api", …)` 工廠只提供 `putRemoteSlot`，需補上 `fetchRemoteSlot: vi.fn()`；既有 it 不改。
- 每個 commit `pnpm -r exec tsc --noEmit` exit 0。

### Decision D6: 封存後的 spec 警告數

兩條 ADDED Requirement 本文 ≤ 500 字（propose 量測見 environment.md）。三條 MODIFIED（`match-stage` 兩條、`round-lifecycle` 一條）皆以 python 從主 spec 複製整個區塊後只改一句，其餘逐字相同；封存後 `openspec validate --specs --strict` 的 WARNING 數 MUST 不多於封存前。

## 既有測試檔變動清單

| 檔案 | 變動 | 理由 |
|---|---|---|
| `nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts` | 新增 4 個 it；既有 it 不改 | 既有「已有進度的場次再次進入時保留既有進度不覆蓋」的槽為 `playing`，新規則下仍成立 |
| `nextjs-pickball/components/matchmaker/CourtCard.test.tsx` | 新增 2 個 it；`vi.mock` 工廠補 `fetchRemoteSlot` 替身；`afterEach` 補 `mockReset` | 元件改經 `ensureRemoteMatchSlot` 呼叫兩個 API |
| `nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts` | 新增 1 個 test | — |
| `nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts` | 新增 1 個 test | — |

既有 it／test 的名稱與斷言一律不改。清單之外的既有測試需要修改時，停下回報 coordinator。

## Risks / Trade-offs

- [Risk] 前兩個 change 合併後的實際介面與本設計的前提不同（例如 `RESET` 不帶 `scoringMode`）→ Mitigation: tasks 1.2 逐項核對 Context 第一段，不符就停下回報。
- [Risk] 既有 E2E 有攔截 `**/api/matchmaker/slots/*` 的 test（`round-sync.spec.ts`、`account-switch.spec.ts`），入口多一次 GET 後行為改變 → Mitigation: tasks 1.2 逐一讀過這些攔截的範圍；合併前 gate 的 `user-data` project 全綠才算數。
- [Risk] MODIFIED 區塊在 propose 之後、apply 之前被其他 change 改動，封存時把別人的修改蓋回去 → Mitigation: tasks 1.2 以腳本比對 delta 的 MODIFIED 區塊與主 spec，差異只能是預期的那一句；不符就以最新主 spec 重新產生 delta 後再繼續。
- [Risk] 雲端再次進入時 GET 失敗而被擋在對戰頁 → 可重試；此時計分板頁也載不到資料，並非新的失敗點。
- [Trade-off] 雲端再次進入多一次 GET（需對齊時再多一次 PUT）。接受：單一使用者、低頻操作。
- [Trade-off] 已開著的計分板頁不會自動更新（proposal「已知限制」）。接受：主持人從對戰頁再進一次即可，另一台裝置在下一次寫入時會收到版本衝突並重新載入。

## Migration Plan

1. 前兩個 change 必須已部署（或同一次 push）。
2. 只改前端；合併後由使用者 push，沒有部署順序的額外要求（後端不變）。
3. 無資料 migration。既有的不一致槽不會被批次修正，下次從對戰頁進入且仍為 `setup` 時才對齊。
4. 回滾：還原 commit 重新部署，行為回到「已有條目原樣保留」。

## Open Questions

### apply 1.2 查證紀錄（2026-12-08，分支起點 `a2b514a0`）

- ① `openspec list` 只剩本 change；`changes/archive/` 有 `2026-12-08-add-rally-scoring-mode` 與 `2026-12-08-add-round-scoring-mode`。
- ② 前提成立：`ScoreboardStateSchema.scoringMode`（`.default("sideOut")`）、`RoundSchema.scoringMode`（`.default(DEFAULT_SCORING_MODE)`）皆存在；`buildMatchSlotSeed` 帶入 `round.scoringMode`；reducer `settingsOf` 含 `scoringMode`，`RESET` 為 `createInitialState(settingsOf(state))`；`createInitialState` 在 `rally` 下 `serverNumber` 1、`isFirstServiceOfGame` false。
- ③ Context 表逐列相符（`CourtCard.handleEnterScoreboard`／`handleEnterScoreboardRemote`、`ensureMatchSlot`、`round-api` 的 `fetchRemoteSlot`／`putRemoteSlot` 與五種結果、後端 `putSlot` version 0 條件、`isTargetScoreLocked`、`ScoreboardSetup` 綁定模式只有先發球方可選（計分方式下拉在綁定時同樣不渲染）、`useRemoteMatchSlotStore` 409 後 GET＋`HYDRATE`）。
- ④ `match-stage`「場地區塊的計分板入口」與主 spec 恰一行不同，維持原樣。`round-lifecycle`「登入時回合與場次分槽以雲端為準」與主 spec 差三行：`add-round-scoring-mode` 封存時把主 spec 改為「八個操作」並在第 3 點加入 `setScoringMode`，本 delta 是在那之前複製的。已以腳本從最新主 spec 重新產生整個區塊、只套用 `CourtCard` 雲端入口那一句的修改，複驗為恰一行不同（148 行對 148 行；主 spec 兩個區塊尾端皆無 `---`）。
- ⑤ `round-sync.spec.ts`、`account-switch.spec.ts` 攔截 `/api/matchmaker/slots` 的 test 已逐一讀過，入口在 409 後多一次 GET 不改變其斷言：「登入時場次計分板的進度在重新整理後由雲端還原且不寫入本機」再次進入時槽為 `playing`，GET 後不需對齊即導向，`waitForResponse(isSlotPut)` 仍抓到第一個 409；「分槽建立失敗時不導向並提示，恢復後可再進入」與 account-switch「本分頁進入計分板不會在 B 建立分槽」都在第一個 PUT 就失敗（500／401），不進入 GET。無疑慮。
- ⑥ `ensureMatchSlot`／`putRemoteSlot` 的非測試呼叫點為 `CourtCard.tsx`、`useRemoteMatchSlotStore.ts` 與定義處，與 design 相符。
- ⑦ `openspec validate align-setup-slot-with-round --strict` valid；ADDED 標題與主 spec 既有標題無逐字重複；ADDED 本文長度 437／492。
- **主 spec 其他敘述是否過時**：`match-stage`「計分板入口的 seed 帶入該輪計分方式」有一句「已有條目時不覆蓋的規則不變」。apply 時判定不需補 MODIFIED；verify 第 1 輪改判為需要並已補上（見「Verify 處置紀錄」S1）：封存後該句與「尚未開打的計分板槽對齊該輪設定」字面衝突，故在 delta 以 MODIFIED 複製整個區塊、只把該句改為指向入口規則與對齊 Requirement。`scoreboard`「SET_SCORING_MODE 綁定場次一律忽略」講的是計分板頁內的 Action，對齊在入口以 `RESET` 重建、不經該 Action，也不衝突。
- **預期數字更新**：environment.md 以 propose 時的推算寫 `--list` 1111→1117；1.1 實測基線為 1116，故完成後預期 **1122 tests in 53 files**。前端單元測試基線 257／1589，完成後預期 **258／1601**（verify 第 1 輪新增 1 個 it 後為 **258／1602**）。

### apply 期間待 coordinator 決定

- `nextjs-pickball/CLAUDE.md`「目錄約定」的「對戰頁雲端模式」條目仍寫 `CourtCard`「先 await 分槽 `PUT`（version 0），結果為 ok 或 conflict 才導向」，與本 change 的新流程（409 後經 `ensureRemoteMatchSlot` 讀回並對齊，GET 失敗不導向）不符。該檔不在 proposal Impact 內，apply 期間未改；建議合併前由 coordinator 決定是否以一個 `docs:` commit 更新該句。

## Verify 處置紀錄

### 第 1 輪

結果 0 CRITICAL／1 WARNING／5 SUGGESTION；coordinator 裁決 S1～S5 全部修正。

| 編號 | 等級 | 原文摘要 | 處置與 commit |
|---|---|---|---|
| W1 | WARNING | `nextjs-pickball/CLAUDE.md:119` 對戰頁雲端模式條目仍寫「PUT（version 0）結果為 ok 或 conflict 才導向」，已過時 | 修正（coordinator，獨立 `docs:` commit）：改寫為 `ensureRemoteMatchSlot` 的流程（409 後 GET、需要時以讀回版本 PUT 對齊、`ready` 才導向、`unauthorized` 時 `refresh()`、GET 失敗不導向）。依使用者 /goal「warning 都幫我處理」處理；該檔不在 proposal Impact，屬 verify 擴大 |
| S1 | SUGGESTION | 主 spec `match-stage`「計分板入口的 seed 帶入該輪計分方式」的「已有條目時不覆蓋的規則不變」封存後與 ADDED「尚未開打的計分板槽對齊該輪設定」字面衝突 | 以腳本從主 spec 整段複製該 Requirement（17 行、2 個 Scenario、尾端無 `---`）加入 delta 的 MODIFIED，只把該句改為「已有條目時依「場地區塊的計分板入口」處理：已開始計分者原樣保留，仍為 `"setup"` 者依「尚未開打的計分板槽對齊該輪設定」對齊目標分數與計分方式。」；腳本比對恰一行不同；同步 D6、Open Questions 的判定、proposal 與 test-plan。`98806068`。tasks 1.2 ④（「兩個 MODIFIED 區塊」）與 6.3、6.5 的紀錄（含 Final Review「同意不需 MODIFIED」）為當時事實，保留原文，以本紀錄取代 |
| S2 | SUGGESTION | `remote-slot-entry.test.ts` 的 it「分槽已存在且尚未開打時以讀回的版本寫入對齊後的分槽」未斷言 GET 的呼叫參數 | 補 `fetchRemoteSlot` 呼叫 1 次且參數為 `(USER_ID, MATCH_ID)`；regression guard，加入即綠。`6fa43775` |
| S3 | SUGGESTION | `remote-slot-entry.ts` 的「GET 成功但 `value` 為 `undefined` → `"failed"`」與「對齊 PUT 回 401 → `"unauthorized"`」無測試；「對齊寫入遇到版本衝突時仍可導向」未斷言 PUT 次數 | 新增 it「對齊寫入未授權時回報未授權，讀回結果缺少內容時回報失敗」（不改既有 it），並在版本衝突 it 補 `putRemoteSlot` 2 次；regression guard，加入即綠。測試 `977c658c`；delta「未授權與其他失敗」Scenario 擴為七種情況並加入新 it 錨點、test-plan 新增列 `8e652894` |
| S4 | SUGGESTION | `scoreboard-binding.test.ts` it「對齊時保留先發球方、球員顯示資訊與場地編號」在雙打下的 `mode` 斷言分辨不出來源 | 該 it 為本 change 新增（`ec914b06`），於結尾追加以 `{ ...seed, mode: "singles" }` 呼叫 `alignSetupSlot`，斷言非 null 且 `mode` 為 `"doubles"`；regression guard，加入即綠。`0b89a1a7` |
| S5 | SUGGESTION | `round-lifecycle` delta Scenario「場地卡片對齊後才導向」的 WHEN 寫「繼續計分」，測試點的是「進入計分板」 | WHEN 改為「按下該場的計分板入口」；同檔「對齊失敗時不導向」同樣問題一併修正；test-plan 同步。`895472c8` |

- 單檔測試：`remote-slot-entry.test.ts` 6→7 passed、`scoreboard-binding.test.ts` 40 passed；前端單元測試預期由 258／1601 改為 **258／1602**（environment.md、tasks 6.2 已註記）。
- 審查：S1／S5 Spec Reviewer（sonnet）APPROVED；S2～S4 Stage 1（sonnet）APPROVED，建議在 test-plan 補記「補入的斷言屬 regression guard」，已補；Stage 2（opus）APPROVED，Minor 兩項未處理：新 it 內兩段分支同在一個 it（同檔既有多段寫法的前例）、第二段的 `fetchRemoteSlot.mockClear()` 之後未對其斷言（無害）。
- 封存模擬（`/tmp` 複本執行 `openspec archive --yes`，模擬後已刪）：`validate --specs --strict` 0 ERROR／161 WARNING（與封存前相同）；`match-stage`、`round-lifecycle` 以 python 計數無重複標題；主 spec 不再含「已有條目時不覆蓋的規則不變」。

### 第 2 輪

結果 0 CRITICAL／0 WARNING／2 SUGGESTION（coordinator 直接修正）。

| 編號 | 等級 | 原文摘要 | 處置 |
|---|---|---|---|
| S1 | SUGGESTION | `overview.md:7` 的 Size 仍寫「1 條一句話的修改」，第 1 輪 S1 後已是 3 條 MODIFIED | 修正：改為「修改 3 條（match-stage 2 條、round-lifecycle 1 條），各只改一句」 |
| S2 | SUGGESTION | `nextjs-pickball/CLAUDE.md:119` 的新敘述讓人以為 `unauthorized` 不顯示錯誤，且未提 GET 讀回 `data: null` 仍導向 | 修正：改為「`ready`（含 GET 讀回分槽已不存在）才導向；`unauthorized` 時 `refresh()` 並顯示錯誤，`failed`（含 GET 失敗）顯示錯誤，兩者皆不導向」 |
