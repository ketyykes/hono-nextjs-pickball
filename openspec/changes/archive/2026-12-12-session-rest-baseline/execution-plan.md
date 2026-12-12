<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: session-rest-baseline

## Mode

`subagent-driven`

本 change 共七組實作，**依序**派工（後組依賴前組的匯出），每組一個全新的 Implementer：

| 組 | tasks | 內容 | 範圍（只可新增或修改這些檔） |
|---|---|---|---|
| A | §2 | 核心純函式與回應契約 | 新增 `packages/pickball-core/src/matchmaker/rest-baseline.ts`、`test/matchmaker/rest-baseline.test.ts`、`test/api/new-session.test.ts`；修改 `src/api/round.ts`（只加 `NewSessionResponseSchema` 與型別）、`test/module-boundary.test.ts`（只在 `CORE_MODULES` 加一項） |
| B | §3 | 名單的休息次數基準 | 新增 `nextjs-pickball/lib/matchmaker/roster.rest-baseline.test.ts`、`nextjs-pickball/hooks/useRemoteRosterStore.rest-baseline.test.tsx`；修改 `nextjs-pickball/lib/matchmaker/roster.ts` |
| C | §4 | 後端端點 | 新增 `hono-pickball/test/matchmaker-new-session.test.ts`；修改 `hono-pickball/test/expected-user-guard.test.ts`（只補一個樣本、16 改為 17）、`hono-pickball/src/matchmaker/round-repository.ts`、`hono-pickball/src/routes/matchmaker.ts` |
| D | §5 | 前端 API 包裝與命令佇列 | 新增 `nextjs-pickball/lib/sync/round-api.new-session.test.ts`、`nextjs-pickball/lib/sync/round-command-queue.new-session.test.ts`；修改 `lib/sync/round-api.ts`、`lib/sync/round-command-queue.ts`、`hooks/useRemoteRoundStore.ts`（**只**在 `recompute` 加 `newSession` 分支，使型別收斂） |
| E | §6 | 回合 store 的 `startNewSession` | 新增 `nextjs-pickball/hooks/useRoundStore.new-session.test.tsx`、`hooks/useRemoteRoundStore.new-session.test.tsx`；修改 `hooks/useRoundStore.ts`、`hooks/useRemoteRoundStore.ts` |
| F | §7 | 對戰頁入口與文案 | 新增 `nextjs-pickball/components/matchmaker/NewSessionDialog.tsx`、`NewSessionDialog.test.tsx`、`NewSessionDialog.en.test.tsx`、`app/[locale]/matchmaker/page.new-session.test.tsx`；修改 `app/[locale]/matchmaker/page.tsx`、`messages/zh-TW.json`、`messages/en.json`（只加 `matchStage.newSession`） |
| G | §8、§9 | E2E 撰寫（不執行）與文件 | 新增 `nextjs-pickball/tests/e2e/specs/new-session.spec.ts`、`tests/e2e/user-data/new-session-sync.spec.ts`、`tests/e2e/i18n/new-session.spec.ts`；修改 `hono-pickball/CLAUDE.md`、`packages/pickball-core/CLAUDE.md`（只改 tasks 9.1、9.2 指定的字句） |

**派工與審查流程**

- 每組完成後跑 Stage 1 → Stage 2；七組都過後，Final Code Review 一次看完整個 diff。
- C 組的 RED（4.1）派給 `hono-test-writer` agent type（`model: "sonnet"`、`effort: "high"`）；GREEN 與 REFACTOR 由一般 Implementer 接手。

**角色分工**

- leader：§1（對齊與查證）、§10.1～10.5。
- coordinator：10.6（E2E gate）、10.7（preview）、10.8（verify）、10.9（合併、封存與術語表）。

**硬規則**

- **不用 git worktree**：在主 repo 的 `change/session-rest-baseline` 分支上進行（environment.md）。
- **真紅燈**（design D10）：2.1、3.1、4.1、5.1、6.1、7.1 MUST 在 shell 實際看到紅燈，並記下失敗內容。regression guard、E2E 與文件照實標註，**不得偽造紅燈**。
- **實作期間不執行 E2E**：任何角色都不跑 `playwright test`（`--list` 除外）。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭所有說明：
   - TDD 分層、實作期間不執行 E2E、重負載規則。
   - 標註、範圍、授權改動的既有測試。
2. **test-plan.md**：檔頭（含「測試替身約定」與「指令驗收」表）全文，加上該組對應的表格列：
   - A → 「休息次數基準與開新球聚的純函式」全表；「開新球聚的雲端 API」表中 `new-session.test.ts` 那一列。
   - B → 「新增參賽者時休息次數取出場中參賽者的最小值」全表；「出場狀態切換（MODIFIED）」表中的 unit 列。
   - C → 「開新球聚的雲端 API」表的三個 integration 列；「開新球聚端點納入預期帳號守衛與版本下限」全表。
   - D → 「回合命令佇列的開新球聚命令」全表。
   - E → 「開新球聚清除目前回合並把休息次數歸零」兩個 unit 列；「雲端模式的開新球聚」兩個 unit 列。
   - F → 「開新球聚的操作入口與二次確認」全表；「開新球聚依語系呈現」的 unit 列。
   - G → 全部五個 `e2e` 列，以及指令驗收表的「E2E 載入」「E2E 不含寫死中文」。
3. **相關 delta spec 全文**（`openspec/changes/session-rest-baseline/specs/<capability>/spec.md`）：
   - A → round-lifecycle「休息次數基準與開新球聚的純函式」，以及「開新球聚的雲端 API」的最後一個 Scenario。
   - B → player-roster 兩條全文。
   - C → round-lifecycle「開新球聚的雲端 API」；user-data-sync 全文。
   - D → round-lifecycle「回合命令佇列的開新球聚命令」。
   - E → round-lifecycle「開新球聚清除目前回合並把休息次數歸零」「雲端模式的開新球聚」。
   - F → match-stage 全文。
   - G → 五個 E2E Scenario，各自所屬的 Requirement 全文。
4. **相關 design 片段**：
   - 共同：Context 表、Goals、Non-Goals、D10、「既有測試檔變動清單」、Risks 全文。
   - 各組另加：A → D1、D2；B → D1、D3；C → D5、D8；D → D6；E → D4、D6；F → D4、D7、「使用者可見文案」；G → D7、「使用者可見文案」、「新增翻譯用語」。
5. **既有介面**：指定以 Read 讀完的絕對路徑，前綴皆為 `C:/Users/user/Desktop/project/hono-nextjs-pickball/`。
   - A：
     - `packages/pickball-core/src/matchmaker/candidates.ts`（參考，**不可修改**）。
     - `src/matchmaker/round.ts` 第 80～100、240～270 行（`RestSettlement`、`computeRestSettlements`）。
     - `src/api/round.ts` 全檔。
     - `test/module-boundary.test.ts` 全檔。
     - `test/api/round.test.ts` 第 1～40 行（契約測試寫法）。
     - `packages/pickball-core/CLAUDE.md`。
   - B：
     - `nextjs-pickball/lib/matchmaker/roster.ts` 全檔、同目錄 `roster.test.ts` 第 1～30 行。
     - `roster-csv.ts` 第 280～340 行、`roster-csv.test.ts` 第 1～40 與 660～720 行。
     - `nextjs-pickball/hooks/useRemoteRosterStore.ts` 第 300～400 行、`useRemoteRosterStore.test.tsx` 第 1～120 與 200～230 行（替身寫法）。
   - C：
     - `hono-pickball/src/routes/matchmaker.ts` 全檔。
     - `src/matchmaker/round-repository.ts` 全檔、`players-repository.ts` 第 1～30 與 130～150 行、`version-floor.ts` 全檔。
     - `test/expected-user-guard.test.ts` 全檔、`test/version-floor.test.ts` 第 1～130 行、`test/helpers/matchmaker-fixtures.ts` 全檔。
     - `hono-pickball/CLAUDE.md`。
   - D：
     - `nextjs-pickball/lib/sync/round-command-queue.ts` 全檔、`round-command-queue.test.ts` 第 1～140 行。
     - `lib/sync/round-api.ts` 全檔、`round-api.test.ts` 第 1～60 行、`lib/sync/api-client.ts` 全檔。
     - `hooks/useRemoteRoundStore.ts` 第 255～290 行。
   - E：
     - `nextjs-pickball/hooks/useRoundStore.ts` 全檔、`useRoundStore.test.tsx` 第 1～150 行。
     - `hooks/useRemoteRoundStore.ts` 全檔、`useRemoteRoundStore.test.tsx` 第 1～160 行。
     - `lib/scoreboard/match-slots.ts` 第 85～115 行。
     - §2 完成後的 `packages/pickball-core/src/matchmaker/rest-baseline.ts`。
     - §5 完成後的 `lib/sync/round-api.ts`、`round-command-queue.ts`。
   - F：
     - `nextjs-pickball/app/[locale]/matchmaker/page.tsx` 全檔、`page.errors.test.tsx` 全檔。
     - `components/matchmaker/ResetRosterDialog.tsx`、`components/matchmaker/PlayerCard.en.test.tsx`。
     - `components/ui/alert-dialog.tsx`、`components/ui/button.tsx`。
     - `messages/zh-TW.json` 與 `en.json` 的 `matchStage` 段、`lib/matchmaker/round-settings.ts`。
   - G：
     - `nextjs-pickball/tests/e2e/specs/match-stage.spec.ts` 第 1～80 與 540～610 行（預置名單、`KNOWN_DEV_ONLY_NOISE`、設為暫停）。
     - `tests/e2e/user-data/round-sync.spec.ts` 第 1～80 與 520～545 行（`seedCloudPlayers`、`generateRound`、`expectedUserHeaders`）。
     - `tests/e2e/i18n/matchmaker-play.spec.ts` 第 1～60 行。
     - `playwright.config.ts`（只讀）、`hono-pickball/CLAUDE.md` 第 80～120 行、`packages/pickball-core/CLAUDE.md`。
6. **「不給你」清單**：其他組的 tasks 與 design 片段、無關的 capability spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change、`docs/**`、`session-ops-runbook-p1-p7.md`、`simulation/**`。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `C:/Users/user/Desktop/project/hono-nextjs-pickball`，分支 `change/session-rest-baseline`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **本機為 Windows（Git Bash 與 PowerShell）**。
   - subagent 的 shell cwd 每次呼叫都會重設，**每一個指令都以 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && …` 開頭**，在同一個呼叫內執行。
   - **不得在 repo 外的 cwd 執行 pnpm**：corepack 會換成 pnpm 12.9.1，並以 `ERR_PNPM_BAD_PM_VERSION` 失敗。
   - 單檔測試：`pnpm --filter ./<workspace> test --run <相對該 workspace 的路徑…>`。**`--run` 前不可加 `--`**，否則 vitest 收不到路徑，會跑完整套。

b. **實作期間不執行 E2E**。
   - 任何角色都不跑 `playwright test`；只允許 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball exec playwright test --list`。
   - 以 E2E 驗收的項目一律標「E2E 驗收（合併前 gate）」。

c. **真紅燈要真的**。
   - 每個 RED task 寫完測試後**先執行、在 shell 看到失敗**再 commit。紀錄寫下失敗訊息摘要與 failed／passed 數（預期見 tasks）。
   - 失敗原因 MUST 是「功能不存在或值不符」，不是語法、mock 設定或拼錯路徑。
   - **不得以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
   - 早已成立的行為（3.1 的兩個 it、4.1 守衛檔中可能已綠的 it）只能照實標 regression guard。

d. **TDD 三步、逐 task 一個 commit**。
   - 前綴：RED 用 `test:`、GREEN 用 `feat:`、REFACTOR 用 `refactor:`（無壞味道則註記 skipped、不 commit）、文件用 `docs:`；`test:` 與 `feat:` 不得合併成一個 commit。
   - commit 訊息用 Conventional Commits、繁體中文；**不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。
   - 註解只寫「為什麼」，用繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。

e. **範圍**。
   - 改動 MUST 落在該組「範圍」欄的檔案內，並逐字遵守 design 定稿（D1～D10）與 delta spec。
   - it／test 名稱 MUST 與 delta spec「驗收」逐字一致，不得自行增刪 it。
   - **授權改動的既有測試檔只有兩個**：A 組的 `module-boundary.test.ts`（`CORE_MODULES` 加一項）、C 組的 `expected-user-guard.test.ts`（補一個樣本、16 改為 17）。
   - 其他既有測試若因本組改動轉紅，停下回報 `BLOCKED`，不得改測試遷就。

f. **不改排序**：`packages/pickball-core/src/matchmaker/candidates.ts`、`allocation.ts`、`round.ts` SHALL NOT 修改。若發現非改排序不可，停下回報 `BLOCKED`。

g. **文案與相依**。
   - 只有 F 組可改 `messages/*.json`，且只能新增 `matchStage.newSession` 的六個 key（值逐字照 design「使用者可見文案」）。
   - SHALL NOT 改 `i18n/**`（含 `client-namespaces.ts`、寫死漢字允許清單）、`package.json`、`pnpm-lock.yaml`、`wrangler.jsonc`、`hono-pickball/drizzle/**`。
   - 元件與 E2E 的文案一律由 `messages/*.json` 取得，**不寫死任何中文或英文字面量**（test 名稱與註解除外）。

h. **型別**：以 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm -r exec tsc --noEmit` 的 exit code 為準，編輯器診斷不可信。
   - 核心測試另跑 `pnpm --filter ./packages/pickball-core typecheck`；後端測試另跑 `pnpm --filter ./hono-pickball typecheck`。
   - 2.1、5.1、6.1、7.1 的 RED commit 會有型別錯誤（匯入尚不存在的符號），其 GREEN MUST 在**同一次派工內**緊接完成，讓 tsc 回到 exit 0。其餘每個 commit 都必須 tsc exit 0。
   - 改動的前端檔 ESLint：`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball exec eslint <檔案…>`，須 0 errors。

i. **重負載指令**（全套單元測試、全套 lint、build、dev server）一次只跑一個、前景執行，不得背景並行；單檔或單目錄 vitest 不算重負載。
   - 後端測試在受限沙箱噴 `listen EPERM 127.0.0.1` 屬環境限制，放行後重跑。
   - 清殘留 process 只 kill 路徑含 `hono-nextjs-pickball` 的 PID：先以 `netstat -ano | findstr ":3005 :8787"` 找 PID，再以 PowerShell `Get-Process -Id <pid> | Select-Object Path` 確認路徑。禁止依名稱整批 kill。

j. **git**：repo 已設定 `core.autocrlf=false`、檔案一律 LF，**不得改 git 設定、不得把檔案存成 CRLF**。禁止 `git worktree add`、切換分支、`git merge`、`git push`、`git commit --amend`、`--no-verify`。

k. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）。只允許 `--local` 與 `--dry-run`；本 change 不需要 D1 migration。

l. **禁止改動的範圍**。
   - SHALL NOT 改動 `openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`session-ops-runbook-p1-p7.md`、`playwright.config.ts`，以及範圍外的任何檔案。
   - SHALL NOT 執行 `openspec archive`。
   - 需要時回報 `BLOCKED` 或 `NEEDS_CONTEXT`。

m. **每次呼叫 Agent tool MUST 帶 `model` 與 `effort: "high"`**（使用者 2026-12-10 指示）。
   - Implementer、Spec Reviewer（含 `hono-test-writer`）用 `sonnet`；Code-Quality、Final 用 `opus`。
   - **不得使用 `fable`、`haiku`**。

n. **派工期間的停止規則**。
   - 派出 subagent 之後 leader 不可結束回合。
   - 脈絡將盡時，在派下一個角色**之前**乾淨停止：狀態寫進 design.md `## Open Questions` 並 commit 後回報。
   - **不得停在 RED 與 GREEN 之間**：主 repo 的 Stop hook 會擋 tsc 紅燈。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model` 與 `effort: "high"`。

### Implementer

- **default_model**: `sonnet`（`effort: high`）；C 組 RED 用 `hono-test-writer` agent type（`sonnet`）。
- **rationale**：行為、檔案位置、it 名稱與預期紅燈都已在 design／test-plan 定稿，sonnet 足以照稿實作；使用者規定實作不得用 haiku、fable。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）。
  - RED 的紅燈數或失敗原因與 tasks 預期不同。
  - GREEN 後出現 design 未列的 tsc 錯誤，或既有測試轉紅。
  - E 組雲端 store 的佇列、`recompute` 與名單同步在 happy-dom 下無法穩定觀察（需判斷是測試寫法問題還是時序問題）。
- **self-review checklist**（結果記入該組最後一個 task 的紀錄）：
  - [ ] `git diff main --stat` 的檔案 ⊆ 該組範圍（外加前組已合法改動的檔案）。
  - [ ] RED 有 shell 紅燈紀錄，失敗原因與 tasks 預期相符；GREEN 後該組新 it 全綠、tsc exit 0。
  - [ ] A：`module-boundary.test.ts` 只多一行；核心 `typecheck` exit 0。
  - [ ] B：`lib/matchmaker/` 與 `hooks/useRosterStore*`、`hooks/useRemoteRosterStore*` 整批全綠（既有檔不改即綠）。
  - [ ] C：`hono-pickball` 全套單元測試全綠；後端 `typecheck` exit 0；`expected-user-guard.test.ts` 的 diff 只有樣本一條與 `17`。
  - [ ] D：`lib/sync/` 整目錄全綠，`round-command-queue.test.ts` 未修改。
  - [ ] E：`hooks/useRoundStore*`、`hooks/useRemoteRoundStore*`、`app/[locale]/matchmaker/` 全綠。
  - [ ] F：`components/matchmaker/`、`app/[locale]/matchmaker/`、`messages/`、`i18n/` 測試全綠；新元件不含漢字。
  - [ ] G：`--list` 為 1.1 值 +17 tests／+3 files；三個 E2E 檔的字串字面量不含中文；兩份 `CLAUDE.md` 的 diff 只有 9.1、9.2 指定的字句。
  - [ ] 改動的前端檔 ESLint 0 errors。

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`（`effort: high`）
- **rationale**：對照 delta Scenario、test-plan 與範圍，檢查越界與遺漏，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 該組每個 Scenario 與 test-plan 列都有對應測試；it／test 名稱與 delta「驗收」逐字相同；斷言內容符合 Scenario 的 GIVEN／WHEN／THEN。
  - [ ] 紅燈紀錄真實、原因正確，沒有 mutation 偽造；regression guard 照實標註。
  - [ ] 沒有做 spec 沒要求的事，例如改排序、改 `RoundControls`、新增儲存 key、新增錯誤碼、改其他既有測試、新增 namespace。
  - [ ] 規則語意與 design D1 逐字一致：只升不降、排除本人與暫停出場者、沒有基準時保留本人的值。
  - [ ] C 組：batch 為四條、順序與 D5 相同，所有參賽者 `version + 1`；端點無 body、無守衛 batch。
  - [ ] G 組：E2E 未被執行（只有 `--list`）；文案全取自翻譯檔。
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`（`effort: high`）
- **rationale**：這幾處最容易藏時序與一致性錯誤，最強模型最能抓到：
  - 雲端佇列的命令順序。
  - 樂觀呈現與 `recompute`。
  - 晚到的名單寫入與版本遞增。
  - D1 batch 的版本下限子查詢。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] A：函式不修改輸入；`restBaseline` 在空集合時回 `null` 而非 `Infinity`；型別只用 `import type` 匯入 `Round`、`Player`。
  - [ ] B：`addPlayer` 的 JSDoc 與 `AddPlayerInput` 註解已更新（不再寫「固定從 0 起算」）；切換為暫停時不呼叫基準。
  - [ ] C：
    - 下限子查詢與刪除條件一致。
    - `json_set` 不破壞其他欄位。
    - `RETURNING` 的排序與 `listPlayers` 相同。
    - 沒有 floating promise。
    - 回應以核心 schema 為準。
  - [ ] D：
    - `newSession` 不與 transform 合併送出。
    - 成功時先更新 `confirmed` 再呼叫 `onCommitted`。
    - 失敗路徑沿用 `finish`，不新增重試邏輯。
    - `recompute` 的分支不遺漏 `submit` 的既有行為。
  - [ ] E：
    - 本機 reducer 的清除 action 不影響歷史。
    - 雲端 `onCommitted` 同步更新 `playersRef`。
    - 佇列為 `null` 時確實不送出。
  - [ ] F：
    - 確認鈕為 `destructive`。
    - 停用說明以 `aria-describedby` 連結。
    - 開新球聚前先 `setDraft(settings)`。
    - 外層 div 有 `data-print="hide"` 與 44px 選擇器。
    - 不觸發 hardcoded-han 守門。
  - [ ] G：
    - `expect.poll` 取代固定等待。
    - 預置資料不污染其他 spec。
    - `pageerror` 過濾沿用 `KNOWN_DEV_ONLY_NOISE`。
  - [ ] 改動符合所在檔案既有格式（tab 縮排、雙引號、分號；純型別用 `import type`）。
- **SHALL NOT**：重新爭論 design 已定的取捨，例如只升不降、CSV 套用、無條件端點、所有參賽者遞增版本、不改 `RoundControls`。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`（`effort: high`）
- **when**：§2～§9 勾完、10.1～10.4 指令驗收完成後一次。
- **review checklist**：
  - [ ] `git diff main...HEAD --stat` ⊆ proposal Impact＋本 change 的 openspec 目錄。以下無改動：主 spec、schemas、`docs/`、runbook、lockfile、`playwright.config.ts`、`i18n/**`、`candidates.ts`、`allocation.ts`、`round.ts`、`RoundControls.tsx`，以及兩個授權檔以外的既有測試檔。
  - [ ] 三個 workspace 的命名一致：`startNewSession`、`newSession`、`NewSessionResponseSchema`、`/new-session`、`restCountOnJoin`。註解、`CLAUDE.md` 與 delta 的描述彼此一致。
  - [ ] 單元測試檔數／測試數與 environment.md「完成後預期值」相同；`--list` 為 1.1 值 +17／+3。
  - [ ] delta spec 與實作一致；10 條 delta Requirement 本文 ≤ 500 字；tasks 中的真紅燈、regression guard、E2E 驗收與不適用 TDD 的標註，與各自紀錄一致。
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus`（仍帶 `effort: high`）重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現行號、檔案結構或測試基線與 design Context 不符 → 停止回報 coordinator，不得自行改寫 design 或 delta。
  - 任何 RED 沒有紅燈，或紅燈數、原因與預期不同 → 停止回報，不得改斷言遷就。
  - 兩個授權檔以外的既有測試，因改動轉紅 → 停止回報（範圍變更）。
  - 需要改排序、`RoundControls.tsx`、`i18n/**`、D1 schema，或範圍外檔案 → 停止回報（範圍變更）。

## Model selection principle

用能勝任該角色的最弱模型。Implementer 與 Spec Reviewer 用 `sonnet`，Code-Quality 與 Final 用 `opus`；**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model` 與 `effort: "high"`。
