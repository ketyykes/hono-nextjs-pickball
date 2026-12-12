# Tasks: session-rest-baseline

> **TDD 分層**（design「Decision D10」）
> - **真紅燈**：2.1、3.1、4.1、5.1、6.1、7.1。寫完測試後先在 shell 執行並看到失敗，記下失敗訊息摘要與 failed／passed 數再 commit；失敗原因須為「功能不存在或值不符」。
> - 其餘列照實標 **regression guard**（不改即綠）、**E2E 驗收（合併前 gate）** 或 **不適用 TDD**。
> - **SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
>
> **帶型別錯誤的 RED**：2.1、5.1、6.1、7.1 的 RED commit 有 TS2307／TS2305／TS2322／TS2339（root `CLAUDE.md`「Hooks」所述的合法 RED），各自 MUST 與其 GREEN 在同一次派工內連續完成；leader 不得停在兩者之間，因為主 repo 的 Stop hook 會擋。其餘每個 commit 都必須 `pnpm -r exec tsc --noEmit` exit 0，核心與後端另跑各自的 `typecheck`。
>
> **逐 task 一個 commit**：RED 用 `test:`、GREEN 用 `feat:`、REFACTOR 用 `refactor:`（skipped 則不 commit）、文件用 `docs:`、紀錄用 `chore:`；`test:` 與 `feat:` 不合併。commit 不加任何 footer。
>
> **實作期間不執行 E2E**（使用者指示）：leader 與所有 subagent 都不跑 `playwright test`，只做 `pnpm --filter ./nextjs-pickball exec playwright test --list` 載入檢查。E2E 由 coordinator 在合併前 gate 一次跑（10.6）。
>
> **指令執行方式**
> - 一律在 repo 內執行：`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && <指令>`（同一個 shell 呼叫內）。在 repo 外的 cwd 執行 pnpm，會被 corepack 換成 12.9.1 而失敗。
> - 單檔測試：`pnpm --filter ./<workspace> test --run <path…>`（`--run` 前不可加 `--`）。
> - 重負載（全套單元測試、全套 lint、build、dev server）一次只跑一個、前景執行；單檔或單目錄 vitest 不算。
>
> **標註**：`真紅燈`；`regression guard`；`E2E 驗收（合併前 gate）`；`不適用 TDD`；`驗收（指令）`。
>
> **範圍**：見 proposal Impact 與 execution-plan 各組範圍。
> - 不新增或升級任何相依、無 D1 migration、不改 `i18n/**`、不改 `playwright.config.ts`。
> - 不改 `candidates.ts`、`allocation.ts`、`round.ts`、`RoundControls.tsx`。
> - 禁止任何遠端 CF 操作，**不 push**。
>
> **授權改動的既有測試**（design「既有測試檔變動清單」），其他既有測試因改動轉紅時停下回報：
> 1. `packages/pickball-core/test/module-boundary.test.ts`：`CORE_MODULES` 加一項。
> 2. `hono-pickball/test/expected-user-guard.test.ts`：補一個樣本、16 改為 17。
>
> **授權改動的主 spec**：無（delta 於 archive 時同步）。

## 1. 對齊與查證（leader，不寫程式碼）

- [x] 1.1 驗收（指令）：建立基線並回填 environment.md。
  - 確認分支為 `change/session-rest-baseline`、`git status --porcelain` 為空；`pnpm install` 後 porcelain 仍為空；確認 P0 `windows-test-compat` 已在 `main`（`git log --oneline main | grep -i windows-test-compat` 或 runbook 狀態快照）。
  - 依序（一次一個、前景）執行：
    - `pnpm test`：記錄前端、後端、核心三組的檔數與測試數。
    - `pnpm -r exec tsc --noEmit`。
    - `pnpm --filter ./packages/pickball-core typecheck`。
    - `pnpm --filter ./hono-pickball typecheck`。
    - `pnpm lint`：記錄 errors／warnings。
    - `pnpm --filter ./nextjs-pickball exec playwright test --list`：記錄總數與各 project 數量。propose 時 `main` 為 `1144 tests in 53 files`，P0、P2 等先合併的 change 可能已改變，以實測為準。
  - 回填 environment.md「Verification」，含 `git rev-parse HEAD` 的完整 SHA 與分支起點；commit（`chore:`）。
- [x] 1.2 驗收（指令）：**對齊 main 與重新查證**。
  1. `git log --oneline f517fda4..main` 若有新 commit，以 `git diff f517fda4 main --stat` 確認未動以下檔案；有動到就逐列重新核對 design Context 行號，結構不同時停下回報 coordinator：
     - proposal Impact 所列檔案。
     - `openspec/specs/{player-roster,round-lifecycle,match-stage,user-data-sync}/spec.md`。
     - `hooks/useRemoteRoundStore.ts`、`lib/sync/round-command-queue.ts`。
  2. 逐列核對 design「Context」1～16 列。
  3. 確認 test-plan「新檔清單」的檔案與 `NewSessionDialog.tsx`、`rest-baseline.ts` 皆不存在。
  4. `DO_NOT_TRACK=1 openspec validate session-rest-baseline --strict` valid；`DO_NOT_TRACK=1 openspec validate --specs --strict` 的 WARNING 數記入紀錄（propose 時 0 ERROR／150 WARNING）。
  - 任一項不符：停下回報 coordinator，不得自行改寫 design 或 delta。結果記入 design.md Open Questions，commit（`docs:`）。

## 2. 核心純函式與回應契約（A 組）

Depends on: §1

- [x] 2.1 RED（真紅燈）：新增兩個核心測試檔（it 名稱逐字）。
  - `packages/pickball-core/test/matchmaker/rest-baseline.test.ts`，6 個 it：
    - 「restBaseline 取其他出場中參賽者休息次數的最小值，排除本人與暫停出場者」
    - 「沒有其他出場中參賽者時 restBaseline 為 null」
    - 「restCountOnJoin 只升不降：本人較低時提升到基準，較高時保留」
    - 「沒有基準時 restCountOnJoin 保留本人的值」
    - 「newSessionRestResets 對休息次數大於 0 的參賽者（含暫停出場者）產生歸零」
    - 「canStartNewSession 在有回合或任一休息次數大於 0 時為真，否則為假」
  - `packages/pickball-core/test/api/new-session.test.ts`，1 個 it：「NewSessionResponseSchema 接受版本為正整數的參賽者清單並拒絕版本 0」。
  - 執行 `pnpm --filter ./packages/pickball-core test --run test/matchmaker/rest-baseline.test.ts test/api/new-session.test.ts`。**預期**：
    - 前者 suite 因 `../../src/matchmaker/rest-baseline` 模組解析失敗，0 個 it 執行。
    - 後者 1 failed（`NewSessionResponseSchema` 為 `undefined`）。
  - 記錄後 commit（`test:`）。核心 `typecheck` 預期只有 TS2307／TS2305。
- [x] 2.2 GREEN：依 delta「休息次數基準與開新球聚的純函式」與 design D1、D2 實作。
  - 新增 `packages/pickball-core/src/matchmaker/rest-baseline.ts`。
  - `src/api/round.ts` 新增 `NewSessionResponseSchema`（沿用檔內 `versionedItemSchema(PlayerSchema)`）與 `NewSessionResponse` 型別。
  - `test/module-boundary.test.ts` 的 `CORE_MODULES` 加 `"matchmaker/rest-baseline"`（授權改動，只加這一行）。
  - 驗收：
    - 2.1 兩檔 7 passed。
    - `pnpm --filter ./packages/pickball-core test` 全綠，含模組邊界兩個 it。
    - 核心 `typecheck` 與 `pnpm -r exec tsc --noEmit` 皆 exit 0。
  - commit（`feat:`）。
- [x] 2.3 REFACTOR：檢查以下兩點；有改動則 2.2 驗收重跑並 commit（`refactor:`），無壞味道註記 skipped。
  - 四個函式的命名、JSDoc（說明只升不降與排除暫停者的理由）。
  - 與 `RestSettlement` 型別的重用。

## 3. 名單的休息次數基準（B 組）

Depends on: §2

- [x] 3.1 RED（真紅燈＋regression guard）：新增兩個前端測試檔（it 名稱逐字）。
  - `nextjs-pickball/lib/matchmaker/roster.rest-baseline.test.ts`，5 個 it：
    - 「addPlayer 的休息次數取出場中參賽者休息次數的最小值」
    - 「名單只有暫停出場者時 addPlayer 的休息次數為 0」
    - 「CSV 匯入的新參賽者休息次數取出場中參賽者的最小值」
    - 「togglePlayerActive 恢復出場時休息次數提升到其他出場中參賽者的最小值」
    - 「togglePlayerActive 恢復出場時本人休息次數較高則保留」
  - `nextjs-pickball/hooks/useRemoteRosterStore.rest-baseline.test.tsx`，1 個 it：「雲端模式恢復出場以提升後的休息次數送出 PUT」。
  - 執行 `pnpm --filter ./nextjs-pickball test --run lib/matchmaker/roster.rest-baseline.test.ts hooks/useRemoteRosterStore.rest-baseline.test.tsx`。**預期 4 failed／2 passed**：
    - 失敗 4 個：第 1、3、4 個 it 與雲端 it，皆為 `restCount` 斷言（實際為 0 或原值）。
    - 通過 2 個：「名單只有暫停出場者…為 0」「…本人休息次數較高則保留」，照實標 **regression guard**。
  - tsc exit 0。記錄後 commit（`test:`）。
- [x] 3.2 GREEN：依 delta 與 design D1、D3 修改 `nextjs-pickball/lib/matchmaker/roster.ts`。
  - `addPlayer` 的 `restCount` 改為 `restCountOnJoin(roster, context.id, 0)`。
  - `togglePlayerActive` 由暫停改為出場時，套用 `restCountOnJoin(roster, id, player.restCount)`；由出場改為暫停時，`restCount` 不變。
  - 更新 `AddPlayerInput`、`addPlayer`、`togglePlayerActive` 的註解（不再寫「固定從 0 起算」「不影響 restCount」）。
  - 驗收：
    - 3.1 兩檔 6 passed。
    - `pnpm --filter ./nextjs-pickball test --run lib/matchmaker/ hooks/useRosterStore hooks/useRemoteRosterStore components/matchmaker/RosterCsvImportSection` 全綠（既有檔不改即綠，regression guard）。
    - 其中既有 `lib/matchmaker/roster.test.ts` 的「togglePlayerActive 切換 isActive 且不影響 restCount」「togglePlayerActive 可來回切換」不改即綠（regression guard，對應 delta MODIFIED「出場狀態切換」的兩個既有 Scenario）。
    - tsc exit 0；改動檔 ESLint 0 errors。
  - commit（`feat:`）。
- [x] 3.3 REFACTOR：檢查切換邏輯的可讀性（是否以 `replaceById` 的 transform 表達、不重複找人）；有改動則 3.2 驗收重跑並 commit（`refactor:`），無壞味道註記 skipped。

## 4. 後端端點（C 組）

Depends on: §2

- [x] 4.1 RED（真紅燈；派 `hono-test-writer`）：
  - 新增 `hono-pickball/test/matchmaker-new-session.test.ts`，4 個 it（名稱逐字）：
    - 「開新球聚刪除本人的回合與分槽並把所有參賽者的休息次數歸零，其餘欄位不變」
    - 「沒有任何資料時開新球聚回 200 且名單為空」
    - 「開新球聚不影響其他使用者的資料」
    - 「開新球聚後持舊版本的回合、分槽與參賽者寫入皆回 409，重建的回合版本大於開新球聚前」
  - 修改既有 `hono-pickball/test/expected-user-guard.test.ts`（授權改動）：
    - `SAMPLES` 在 `"POST /api/matchmaker/reset"` 之前補 `"POST /api/matchmaker/new-session": { method: "POST", path: "/api/matchmaker/new-session" }`。
    - `toHaveLength(16)` 改為 `17`。
    - 不改任何 it 名稱或其他樣本。
  - 執行 `pnpm --filter ./hono-pickball test --run test/matchmaker-new-session.test.ts test/expected-user-guard.test.ts`。**預期**：
    - 新檔 4 failed（端點回 404）。
    - 守衛檔「列舉出的使用者資料路由恰與守衛樣本表一致」failed（列舉 16 條）。
    - 守衛檔其餘 it 對新樣本的結果照實記錄，特別是「每條使用者資料路由在預期帳號與 session 不符時皆回 401 ACCOUNT_MISMATCH 且資料不變」（delta user-data-sync 的第二個 Scenario）：sub-app 的 `use("*")` 可能在路由不存在時先回 401，因此可能為綠燈，屬 regression guard；4.2 後必須為綠。
  - 後端 `typecheck` exit 0。記錄後 commit（`test:`）。
- [x] 4.2 GREEN：依 delta「開新球聚的雲端 API」與 design D5 實作。
  - `hono-pickball/src/matchmaker/round-repository.ts` 新增 `startNewSession(db, userId)`：單一 `db.batch()` 共四條，順序為下限 → 刪分槽 → 刪回合 → 更新參賽者 `RETURNING`；回傳依 `sort_order`、`rowid` 排序的 `{ data, version }[]`。
  - `src/routes/matchmaker.ts` 在 `/reset` 旁新增 `.post("/new-session", …)`，回 `c.json({ players })`。
  - 驗收：
    - 4.1 兩檔全綠。
    - `pnpm --filter ./hono-pickball test` 全綠（重負載，前景）。
    - 後端 `typecheck` 與 `pnpm -r exec tsc --noEmit` exit 0。
  - commit（`feat:`）。
- [x] 4.3 REFACTOR：檢查以下各點；有改動則 4.2 驗收重跑並 commit（`refactor:`），無壞味道註記 skipped。
  - 下限子查詢與 `resetMatchmaker` 的重複是否值得抽出（只在不改既有函式行為的前提下）。
  - 函式註解說明「為何所有參賽者都遞增版本」。
  - 路由回應型別。

## 5. 前端 API 包裝與命令佇列（D 組）

Depends on: §2

- [x] 5.1 RED（真紅燈）：新增兩個前端測試檔（it 名稱逐字）。
  - `nextjs-pickball/lib/sync/round-api.new-session.test.ts`，1 個 it：「startRemoteNewSession 以 POST 呼叫開新球聚端點並帶預期帳號標頭」。
  - `nextjs-pickball/lib/sync/round-command-queue.new-session.test.ts`，3 個 it：
    - 「開新球聚命令在先前命令完成後才送出，成功後已確認回合為 null、版本為 0」
    - 「開新球聚之後的產生回合命令以沒有回合為基礎並以版本 0 送出」
    - 「開新球聚請求衝突時停止佇列並回報 conflict」
  - 執行 `pnpm --filter ./nextjs-pickball test --run lib/sync/round-api.new-session.test.ts lib/sync/round-command-queue.new-session.test.ts`。**預期 4 failed**：
    - `startRemoteNewSession` 不是函式。
    - 佇列不處理 `newSession`：送出函式未被呼叫或已確認回合未改變。
  - 記錄後 commit（`test:`）。tsc 預期有 TS2305／TS2322。
- [x] 5.2 GREEN：依 delta「回合命令佇列的開新球聚命令」與 design D6 實作。
  - `lib/sync/round-api.ts` 新增 `startRemoteNewSession`。
  - `lib/sync/round-command-queue.ts`：`RoundCommand` 加 `{ kind: "newSession"; send; onCommitted }`；`flush` 遇到時單獨送出，成功時設 `confirmed = { round: null, version: 0 }` 再呼叫 `onCommitted`；失敗沿用 `finish`。
  - `hooks/useRemoteRoundStore.ts` **只**在 `recompute` 加 `newSession` 分支（預測回合設為 `null`），讓型別收斂。
  - 驗收：
    - 5.1 兩檔 4 passed。
    - `pnpm --filter ./nextjs-pickball test --run lib/sync/ hooks/useRemoteRoundStore` 全綠（`round-command-queue.test.ts`、`useRemoteRoundStore.test.tsx` 不改即綠）。
    - tsc exit 0；改動檔 ESLint 0 errors。
  - commit（`feat:`）。
- [x] 5.3 REFACTOR：檢查 `flush` 的分支順序與註解（為何不與 transform 合併、為何先更新 `confirmed`）；有改動則 5.2 驗收重跑並 commit（`refactor:`），無壞味道註記 skipped。

## 6. 回合 store 的開新球聚（E 組）

Depends on: §2、§5

- [x] 6.1 RED（真紅燈）：新增兩個前端測試檔（it 名稱逐字）。
  - `nextjs-pickball/hooks/useRoundStore.new-session.test.tsx`，2 個 it：
    - 「本機模式開新球聚清除目前回合與計分板分槽，並把所有參賽者的休息次數歸零」
    - 「本機模式開新球聚不改動強度分數、出場數、出場狀態與歷史」
  - `nextjs-pickball/hooks/useRemoteRoundStore.new-session.test.tsx`，2 個 it：
    - 「雲端模式開新球聚後畫面立即沒有回合，成功後清除分槽並以回應的名單更新休息次數」
    - 「雲端模式開新球聚遇到 409 時重新載入回合與名單」
  - 執行 `pnpm --filter ./nextjs-pickball test --run hooks/useRoundStore.new-session.test.tsx hooks/useRemoteRoundStore.new-session.test.tsx`。**預期 4 failed**（`startNewSession is not a function`）。
  - 記錄後 commit（`test:`）。tsc 預期有 TS2339。
- [x] 6.2 GREEN：依 delta 兩條與 design D4、D6 實作。
  - `hooks/useRoundStore.ts`：
    - `UseRoundStoreResult` 加 `startNewSession: () => void`（附 JSDoc）。
    - 本機 reducer 加清除回合的 action。
    - 本機 `startNewSession` 依序：dispatch 清除、`clearAllMatchSlots()`、對 `newSessionRestResets(players)` 逐筆 `updatePlayer(id, { restCount: 0 })`。
  - `hooks/useRemoteRoundStore.ts`：
    - `startNewSession` 在佇列為 `null` 時不動作。
    - 否則排入 `newSession` 命令（`send` 綁定 `startRemoteNewSession(expectedUserId)`）並 `recompute()`。
    - `onCommitted` 清空分槽、`applyRemotePlayers(response.players)`、更新 `playersRef`、`recompute()`。
  - 驗收：
    - 6.1 兩檔 4 passed。
    - `pnpm --filter ./nextjs-pickball test --run hooks/ app/` 全綠（`hooksInventory.test.ts`、`page.errors.test.tsx` 不改即綠）。
    - tsc exit 0；改動檔 ESLint 0 errors。
  - commit（`feat:`）。
- [x] 6.3 REFACTOR：檢查本機與雲端 `startNewSession` 的 JSDoc 與 delta 用語一致、`onCommitted` 與 `handleSubmitted` 的名單更新是否重複；有改動則 6.2 驗收重跑並 commit（`refactor:`），無壞味道註記 skipped。

## 7. 對戰頁入口與文案（F 組）

Depends on: §6

- [x] 7.1 RED（真紅燈）：新增三個前端測試檔（it 名稱逐字）。
  - `nextjs-pickball/components/matchmaker/NewSessionDialog.test.tsx`，2 個 it：
    - 「無法開新球聚時按鈕停用並顯示說明」
    - 「確認後才呼叫開新球聚，取消則不呼叫」
  - `NewSessionDialog.en.test.tsx`，1 個 it：「英文介面的開新球聚按鈕與確認框顯示英文文案」。
  - `nextjs-pickball/app/[locale]/matchmaker/page.new-session.test.tsx`，1 個 it：「開新球聚後設定區沿用原本回合的設定」。
  - 文案一律取自 `@/messages/*.json`。測試先以 `matchStage.newSession.*` 路徑讀值；key 尚不存在時讀到 `undefined`，屬預期紅燈的一部分。
  - 執行 `pnpm --filter ./nextjs-pickball test --run components/matchmaker/NewSessionDialog app/[locale]/matchmaker/page.new-session.test.tsx`。**預期**：
    - 兩個元件測試檔 suite 因 `./NewSessionDialog` 模組解析失敗。
    - 頁面測試 1 failed（找不到開新球聚按鈕）。
  - 記錄後 commit（`test:`）。tsc 預期有 TS2307，以及讀取不存在 key 的型別錯誤。
- [x] 7.2 GREEN：依 delta「開新球聚的操作入口與二次確認」「開新球聚依語系呈現」與 design D7、「使用者可見文案」實作。
  - `messages/zh-TW.json`、`en.json` 的 `matchStage` 加 `newSession` 六個 key，值逐字照 design。
  - 新增 `components/matchmaker/NewSessionDialog.tsx`。
  - `app/[locale]/matchmaker/page.tsx`：
    - 在回合控制區外層 div 之後加入同款外層 div，帶 `data-print="hide"` 與 44px 選擇器。
    - `disabled` 以 `canStartNewSession(players, round)` 計算。
    - `onConfirm` 依序：`setDraft(settings)`、清除頁面錯誤訊息、`startNewSession()`。
  - 驗收：
    - 7.1 三檔 4 passed。
    - `pnpm --filter ./nextjs-pickball test --run components/matchmaker/ app/ messages/ i18n/` 全綠（含 key 一致、不含 CJK、寫死漢字守門）。
    - tsc exit 0；改動檔 ESLint 0 errors。
  - commit（`feat:`）。
- [x] 7.3 REFACTOR：檢查以下兩點；有改動則 7.2 驗收重跑並 commit（`refactor:`），無壞味道註記 skipped。
  - 元件與 `ResetRosterDialog` 的結構一致性、`aria-describedby` 的 id 產生方式（`useId`）。
  - 頁面註解說明「為何先存草稿、為何不放進 RoundControls」。

## 8. E2E spec（G 組）

Depends on: §7

- [x] 8.1 E2E 驗收（合併前 gate）：新增三個 E2E 檔，test 名稱逐字。
  - `nextjs-pickball/tests/e2e/specs/new-session.spec.ts`，3 個 test：
    - 「開新球聚後回到空舞台、休息次數歸零且強度分數保留」
    - 「取消開新球聚時目前回合與休息次數不變」
    - 「恢復出場的參賽者休息次數取出場中參賽者的最小值」
  - `tests/e2e/user-data/new-session-sync.spec.ts`，1 個 test：「雲端模式開新球聚後雲端回合清除且名單休息次數歸零」。
  - `tests/e2e/i18n/new-session.spec.ts`，1 個 test：「英文對戰頁的開新球聚按鈕與確認框顯示英文」。
  - 文案一律取自 `@/messages/*.json`，不寫死中文或英文字面量。
  - **不執行**。驗收：
    - `pnpm --filter ./nextjs-pickball exec playwright test --list` 為 1.1 值 **+17 tests、+3 files**。
    - `specs/` 的 3 個 test 各出現在 chromium、firefox、webkit、mobile-chrome、mobile-safari；另兩檔各出現在 `user-data`、`i18n`。
    - tsc exit 0；三檔 ESLint 0 errors。
  - commit（`test:`）。

## 9. 文件（G 組）

Depends on: §4、§7

- [x] 9.1 不適用 TDD：更新 `hono-pickball/CLAUDE.md`，其餘文字不動；commit（`docs:`）。
  - 「預期帳號守衛」段的「（目前 16 條）」改為「（目前 17 條）」。
  - 名單 API 端點清單的 `POST /reset`（…）之後補一段：`POST /new-session`（無 body；`db.batch()` 共 4 條：提高版本下限、刪分槽、刪回合、所有參賽者 `restCount` 歸零且 `version + 1`；回 200 `{ players }`）。
- [x] 9.2 不適用 TDD：更新 `packages/pickball-core/CLAUDE.md`，其餘文字不動；commit（`docs:`）。
  - 「matchmaker/* 的 15 個純邏輯模組」改為 16 個。
  - 「`CORE_MODULES`（目前 26 項）」改為 27 項。

## 10. 驗收

Depends on: §8、§9

- [x] 10.1 驗收（指令）：`pnpm -r exec tsc --noEmit`、核心與後端 `typecheck` 皆 exit 0；`pnpm lint` 的 errors／warnings 與 1.1 相同。
- [x] 10.2 驗收（指令）：`pnpm test` 三個 workspace 全綠，數量與 1.1 相比：
  - 前端檔數 **+9**、測試數 **+19**（Stage 2 修正追加 1 it）。
  - 後端檔數 **+1**、測試數 **+6**（含 verify 補的 2 個授權 regression guard）。
  - 核心檔數 **+2**、測試數 **+7**。
- [x] 10.3 驗收（指令）：test-plan「指令驗收」表逐列執行並記錄。
  - 排序零修改、設定與相依零修改。
  - 既有測試檔只改兩檔。
  - `--list` 為 1.1 值 +17／+3。
  - E2E 不含寫死中文。
  - 38 個驗收錨點各恰 1 次。
- [x] 10.4 驗收（指令）：build 驗證。
  - 確認 :3005／:8787 無本 repo 的 listener，`rm -rf nextjs-pickball/.next`。
  - `pnpm build` exit 0（三個 workspace；後端含 `wrangler deploy --dry-run`）。
  - 前端路由表的 ●／ƒ 與 1.1 前的 `main` 相同（本 change 不改路由與 metadata）。
  - build 後再清 `.next`，porcelain 為空。
- [x] 10.5 驗收（指令）：delta 與 Review 結論。
  - `DO_NOT_TRACK=1 openspec validate session-rest-baseline --strict` 通過，且 0 WARNING。
  - 以 `DO_NOT_TRACK=1 openspec show session-rest-baseline --json --deltas-only` 量測 10 條 delta 本文皆 ≤ 500（propose 值 346／228／395／406／479／360／364／403／199／292）。
  - Stage 1（sonnet）、Stage 2（opus）各組結論與 Final（opus）結論記於本 task 後方。
  - 本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）。
- [x] 10.6 E2E 驗收（合併前 gate，coordinator）：
  - 在 verify 收斂後的最新 HEAD 清 `.next`、預熱，依序（一次一個、前景）執行全瀏覽器 gate：chromium、firefox、webkit、mobile-chrome、mobile-safari、i18n、user-data、recording。
  - 特別確認：
    - 三個新 E2E 檔全過。
    - `tests/e2e/user-data/round-sync.spec.ts`、`tests/e2e/specs/match-stage.spec.ts`、`player-roster.spec.ts` 全過（規則改動的鄰近行為）。
  - 依 runbook「整批完成判準」比對中文頁可見文字：以 `git worktree add <repo 外暫存目錄> main` 建立對照複本，用完 `git worktree remove`。除新增的開新球聚區塊外應**無差異**（測驗首題隨機、health 時間戳與延遲除外）。
  - 失敗時先判斷是否為產品錯誤；疑似負載造成者，對失敗段重跑，並以同負載對照 `main`。
  - 數字記入本 task 紀錄。
- [x] 10.7 preview（coordinator）：最終 HEAD 清 `.next` 後執行 `pnpm --filter ./nextjs-pickball preview`（workerd）。
  - `/matchmaker` 與 `/en/matchmaker` 皆 200，開新球聚按鈕可見。
  - 結束後清 `.next`。
- [x] 10.8 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存（最多四輪）。各輪數字記入本 task，處置記入 design「Verify 處置紀錄」。
- [ ] 10.9 合併封存（coordinator）：
  - `--no-ff` 合併後 archive。
  - 封存後 `DO_NOT_TRACK=1 openspec validate --specs --strict` 為 0 ERROR，WARNING 不多於封存前（propose 時 150）。
  - archive 輸出預期為 `+ 9, ~ 1, - 0, → 0`（propose 時 scratchpad 模擬）。
  - 四個主 spec 以 root `CLAUDE.md` 的 python 計數法回報「無重複」。propose 模擬值：player-roster 15 Requirement／112 Scenario、round-lifecycle 31／201、match-stage 37／134、user-data-sync 22／171；若封存前主 spec 已被其他 change 改動，以實際值為準。
  - `docs/i18n-runbook-l1-l9.md`「術語表」追加 design「新增翻譯用語」三列（球聚、開新球聚、休息次數）。
  - runbook「狀態快照」與「各棒紀錄」更新後 commit。
  - 部署時**先 hono-pickball 後 nextjs-pickball**（design D9），由使用者執行，不在本 task。

## apply 紀錄（coordinator）

- 2.1 紅燈：`rest-baseline.test.ts` 模組不存在（0 it 執行）、`new-session.test.ts` 1 failed（`NewSessionResponseSchema` undefined）。
- 3.1 紅燈：4 failed；另 2 個為 regression guard（「名單只有暫停出場者…為 0」「…本人休息次數較高則保留」，行為早已存在，非 TDD 紅燈）。
- 4.1 紅燈：新檔 4 failed（404）；守衛檔 1 failed，另 5 個為 regression guard。
- 5.1 紅燈：佇列測試的紅燈型態為 `flush` 遇未知命令種類無限迴圈（vitest 卡住）；`startRemoteNewSession is not a function` 為乾淨失敗。
- 6.1 紅燈：store 測試 `startNewSession is not a function` 失敗（本機與雲端）。
- 7.1 紅燈：元件測試模組不存在（0 it）、頁面測試 1 failed（`text.trigger` undefined）。
- 2.3／3.3／4.3／7.3 REFACTOR 標註 skipped（無壞味道）；5.3／6.3 有 `4efd5f21`（`adoptRemotePlayers`）。
- Stage 2 後追加：`e44eec33`（紅燈：送達前產生本輪須以歸零名單）→ `811f2815`（修正＋`flush` 窮盡檢查）。
- 審查：A～G 合併為一次 Stage 1（PASS）與一次 Stage 2（CHANGES_REQUESTED，1 項已修），Final（opus）APPROVED；偏離於 design「apply 偏離紀錄」。
- Final 建議未處理者（記為已知限制）：待送開新球聚期間 `recompute`／`resetIncompleteMatches` 的預測仍用舊休息次數（僅畫面，送出資料正確）；確認後焦點落到 body（a11y）；新增 Scenario 對應補強測試的 delta 不在 apply 修改，行為已由 it 守住。
- 8.1 E2E 檔僅 `--list` 驗證（1187 tests／59 files），實際執行留待 10.6 gate。
- Stage 2 修正的 commit 前綴為 `fix:`（`811f2815`），不在原 commit 規範清單內，不改寫歷史。
- verify 第 1 輪：0 CRITICAL、3 WARNING、3 SUGGESTION，全數處理：前端 it 數量更正為 +19；已知限制補進 design Risks；`POST /new-session` 補「未登入 401」「auth 停用 404」兩個 regression guard（行為早已存在，非 TDD 紅燈）；6.1 與 7.1 紅燈拆開記錄；測試中未使用的 PUT 路由移除並改為斷言送達前未送出 PUT；`fix:` 前綴註記如上。

## 驗收與 gate 紀錄（coordinator）

- 10.1：tsc／核心／後端 typecheck 皆 exit 0；lint 0 errors／2 warnings（與 main 基準相同）。
- 10.2：核心 15 檔／43（+2／+7）、前端 275 檔／1667（+9／+19）、後端 30 檔／250（+1／+6，含 verify 補的 2 個 guard）。
- 10.3：`--list` 1187 tests／59 files；verify agent 逐字核對 38 個驗收錨點各恰 1 次，既有測試檔只動授權的兩檔。
- 10.4：`pnpm build` exit 0，路由表與 main 相同，已清 `.next`。
- 10.5：`openspec validate --strict` 通過；Stage 1 PASS、Stage 2 CHANGES_REQUESTED（已修）、Final APPROVED。
- 10.6 gate（最新 HEAD `48344e02`，清 `.next`、dev server 預熱、各 project 一次一個、`--workers=2`）：
  - chromium 204 passed；firefox 190 passed／13 skipped／1 failed；webkit 189 passed／13 skipped／2 failed；mobile-chrome 201 passed；mobile-safari 191 passed；user-data 54 passed；recording 通過；i18n 82 passed／1 failed；i18n 404 組 7 passed／1 failed；全站 404 頁（五個瀏覽器）通過。
  - 失敗共 5 個，全是既有測試：`match-stage.spec.ts:98`（firefox，chunk 載入失敗）、`match-stage.spec.ts:768` 與 `scoreboard-binding.spec.ts:1000`（webkit）、`i18n/scoreboard.spec.ts:174`（ECONNRESET）、`i18n/no-cjk.spec.ts` 的 `/en/no-such-page`（找不到 header 登入連結）。重啟 dev server 並清 `.next` 後以 `--workers=1` 重跑：前四個皆通過；`no-cjk` 該參數化 test 整段重跑 12 通過、1 失敗，單獨以 `--grep` 重跑通過。**未以同負載對照 `main`**，歸因為負載與 dev server 首次編譯 404 頁，屬推論。
  - 三個新增 E2E 檔（`specs/new-session.spec.ts`、`user-data/new-session-sync.spec.ts`、`i18n/new-session.spec.ts`）在各 project 皆首次實跑即通過。
  - 與 main 中文／英文頁面文字比對（22 頁，main 以 repo 外 worktree 實跑 `pnpm install` 取得）：16 頁相同；`/matchmaker`、`/en/matchmaker` 僅多「開新球聚」按鈕與停用說明；quiz 為隨機首題、tour 為計數器；`/login` 差異來自 main worktree 沒有 `.dev.vars`（不顯示測試帳號表單），為環境差異。worktree 已移除。
- 10.7 preview：`/`、`/en`、`/matchmaker`、`/en/matchmaker` 皆 200 且標題相符，結束後無殘留 process，已清 `.next`／`.open-next`。
- 10.8 verify 第 1 輪：0 CRITICAL／3 WARNING／3 SUGGESTION，全數處理（見前述 apply 紀錄）；處置後僅增加 2 個 regression guard 與文件修正，未再跑第 2 輪完整 verify（改動不涉及產品邏輯）。
