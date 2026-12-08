<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: align-setup-slot-with-round

## Mode

`subagent-driven`

**前提**：`add-rally-scoring-mode` 與 `add-round-scoring-mode` 皆已合併封存（tasks 1.2 核對）。

三組實作**依序**派工（後一組依賴前一組的函式），每組一個全新 Implementer：

| 組 | tasks | 內容 | 範圍 |
|---|---|---|---|
| A | §2 | 純函式 `alignSetupSlot`、本機 `ensureMatchSlot` | `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`、`scoreboard-binding.test.ts` |
| B | §3、§4 | 雲端入口流程 `ensureRemoteMatchSlot`、`CourtCard` 改用 | `nextjs-pickball/lib/matchmaker/remote-slot-entry.ts`（新）、`remote-slot-entry.test.ts`（新）、`nextjs-pickball/components/matchmaker/CourtCard.tsx`、`CourtCard.test.tsx` |
| C | §5 | 撰寫 E2E（不執行） | `nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`、`nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts` |

每組完成後跑 Stage 1 → Stage 2；三組都過後由 Final Code Review 一次看完整個 diff。
§1、6.1～6.5 由 leader 自己執行；6.6～6.9 由 coordinator 執行。
**不用 git worktree**：在主 repo 的 `change/align-setup-slot-with-round` 分支上進行。
**實作期間不執行 E2E**：任何角色都不跑 `playwright test`（`--list` 除外）。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明。
2. **test-plan.md** 該組對應段落全文（含檔頭說明）：A → `match-stage`「尚未開打的計分板槽對齊該輪設定」的 unit 列；B → `round-lifecycle`「雲端模式進入計分板時對齊尚未開打的分槽」的 unit 列；C → 全部 e2e 列與「指令驗收」的 E2E 載入列。
3. **相關 spec 片段**：本 change `specs/` 下該組對應的 ADDED Requirement 全文，以及 MODIFIED 區塊中被改動的那一段（A → `match-stage` 入口步驟 1；B → `round-lifecycle` 的 `CourtCard` 雲端入口段）；C 貼兩條 ADDED Requirement 全文。
4. **相關 design 片段**：
   - 共同：Context（含第一段前提與現況表）、Goals、Non-Goals、Decision D1、D5、「既有測試檔變動清單」、Risks 全文。
   - A：Decision D2、D3。
   - B：Decision D2（介面）、D4。
   - C：Decision D4 的步驟表。
5. **既有介面**（指定以 Read 讀完的絕對路徑）：
   - A：`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`（`buildMatchSlotSeed`、`ensureMatchSlot`、`isTargetScoreLocked`）與 `scoreboard-binding.test.ts`；`/Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core/src/scoreboard/reducer.ts`（`createInitialState`、`settingsOf`、`RESET`）；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/lib/scoreboard/match-slots.ts`。
   - B：A 組完成後的 `scoreboard-binding.ts`；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/lib/sync/round-api.ts`、`api-client.ts`（結果種類）；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/components/matchmaker/CourtCard.tsx`、`CourtCard.test.tsx`（「CourtCard 的雲端分槽入口」describe 與檔頭的 `vi.mock`）；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/lib/matchmaker/remote-transfer.ts` 與其測試（同層雲端流程的替身寫法）；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/CLAUDE.md` 的 TDD 節。
   - C：`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts`；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/components/matchmaker/RoundControls.tsx`（計分方式與目標分數選擇器的角色與名稱）。
6. **「不給你」清單**：其他組的 tasks 與 design 片段、其他 capability 的主 spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change、`docs/**`。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/align-setup-slot-with-round`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。**不要用 `pnpm --dir <root> --filter`**，cwd 不在 root 時會 No projects matched 且 exit 0。單檔測試：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不可加 `--`）。
b. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`。清 process 只 kill 路徑含本 repo 的 PID，**禁止 `pkill -f`**。
c. **真紅燈要真的**：標「真紅燈」的 it 寫完後**先執行、在 shell 看到失敗**再 commit，紀錄寫下失敗的 it 名稱與 failed／passed 數（預期見 tasks）；失敗原因必須是行為不存在或行為差異，不是語法或 tsc 型別錯誤。regression guard 照實寫「加入即綠」。**不得以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
d. **每個 commit 都必須 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0**（主 repo 的 Stop hook 會擋）；RED 的寫法照 tasks 指定（`import * as` 後轉型、只有簽章的骨架）；GREEN 之後把轉型改回直接匯入。
e. 改動 MUST 落在該組「範圍」欄的檔案內，逐字遵守 design 的定稿。既有 it／test 的名稱與斷言一律不改。已開打的槽（`status !== "setup"`）在任何情況下都不得被改寫。
f. commit 訊息用 Conventional Commits、繁體中文（`test:`、`feat:`、`refactor:`、`chore:`、`docs:`）。註解只寫「為什麼」，繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。**commit 訊息不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。
g. 編輯器診斷不可信，一律以 tsc 的 exit code 為準。改動的前端檔 ESLint：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec eslint <檔案…>`，0 errors。
h. **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py。單檔或單目錄 vitest 不需鎖。
i. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
j. **SHALL NOT** 新增或升級任何相依；SHALL NOT 改動 `hono-pickball/**`、`packages/pickball-core/**`、`nextjs-pickball/messages/**`、`openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`playwright.config.ts`、範圍外的任何檔案；SHALL NOT 執行 `openspec archive`。需要時回報 `BLOCKED`。
k. 不新增使用者可見文字（錯誤提示沿用 `matchStage.court.scoreboardFailed`）；程式碼內不得出現寫死的中文字串（骨架的錯誤訊息用英文），不得新增 `i18n/hardcoded-han-allowlist.ts` 的項目。
l. 派出 subagent 之後 leader 不可結束回合；脈絡將盡就在派下一個角色**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：函式簽章、判定條件與三段請求的結果對應都已在 design 定稿成表；使用者規定實作不得用 haiku。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - 真紅燈的失敗數或失敗原因與 tasks 預期不同
  - GREEN 後既有測試轉紅（特別是「已有進度的場次再次進入時保留既有進度不覆蓋」或 `CourtCard` 既有的雲端入口 it）
  - C 組：`round-sync.spec.ts` 既有的登入、同步等待或清理輔助函式無法直接沿用
- **self-review checklist**（結果記入該組最後一個 task 的紀錄）：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat` 的檔案 ⊆ 該組範圍
  - [ ] 每個真紅燈都有 shell 紅燈紀錄；每個 commit tsc exit 0；GREEN 後沒有殘留的轉型取用或骨架
  - [ ] 既有 it 數量不減、斷言未改
  - [ ] A：`status !== "setup"` 的槽、設定相同的槽都回傳 `null` 且不寫入
  - [ ] B：`ensureRemoteMatchSlot` 的每一列與 design D4 的表一致；`CourtCard.tsx` 不再直接判斷分槽 API 的結果種類
  - [ ] C：只跑 `--list`，總數為 1.1 的值 ＋6

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 delta Scenario、test-plan 與 design D4 的步驟表檢查越界與遺漏，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 該組每個 Scenario 與 test-plan 列都有對應測試，it／test 名稱與 delta「驗收」逐字相同
  - [ ] RED 對應正確的 Scenario；紅燈紀錄真實；regression guard 沒有被寫成真紅燈；B 組的骨架確實不含分支邏輯
  - [ ] 沒有做 spec 沒要求的事（例如對齊球員顯示資訊、對齊已開打的槽、在變更設定時改寫槽、新增文案、改動鎖定條件）
  - [ ] GREEN 只滿足 RED，沒有碰無關 Requirement
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：需判斷「已開打的進度絕不被改寫」在所有分支都成立、雲端三段請求的競態與失敗處理是否正確，最強模型最能抓到遺漏。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] A：`alignSetupSlot` 為純函式、不修改輸入；重建後 `matchId` 以 seed 重申；JSDoc 說明判定條件與 `isTargetScoreLocked` 同源
  - [ ] B：每個請求都帶同一個 `userId`；GET 的 `value === undefined` 有處理；第三步使用讀回的 version 而非 0；沒有吞掉 `unauthorized`
  - [ ] B：`CourtCard` 的連點保護與 `finally` 釋放仍在；錯誤提示與 session 刷新的行為與變更前相同
  - [ ] C：E2E 不寫死文案、不用固定等待；雲端 test 有等到回合同步完成才再次進入
  - [ ] 改動符合所在檔案既有格式（tab 縮排、雙引號、分號）
- **SHALL NOT**：重新爭論規格或 design 已定的取捨（例如入口對齊而非變更時對齊、GET 失敗不導向、以 `RESET` 重建）。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **when**：§2～§5 勾完、6.1～6.4 指令驗收完成後一次。
- **review checklist**：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact＋design「既有測試檔變動清單」＋本 change 的 openspec 目錄；`hono-pickball`、`packages`、`messages`、主 spec、schemas、`docs/`、lockfile、`playwright.config.ts` 無改動
  - [ ] 本機與雲端都只經 `alignSetupSlot` 判定，沒有第二份判定邏輯
  - [ ] 單元測試檔數／測試數與 environment.md「完成後預期值」相同；`--list` ＋6
  - [ ] delta spec 與實作一致；tasks 對真紅燈與 regression guard 的標註與紀錄一致
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現前兩個 change 尚未合併封存，或實際介面與 design Context 的前提不同（特別是 `RESET` 不保留 `scoringMode`）→ 停止回報 coordinator
  - 真紅燈沒有紅（或失敗數、原因與預期不同）→ 停止回報，不得改斷言遷就
  - 清單之外的既有測試需要修改 → 停止回報（範圍變更）
  - 需要改動後端、核心套件或翻譯檔才能完成 → 停止回報
  - `/tmp/lock-fast.sh` 或 `/tmp/heavy-lock.sh` 不存在 → 停止回報，不得略過雙鎖

## Model selection principle

用能勝任該角色的最弱模型；Implementer 與 Spec Reviewer 用 `sonnet`，Code-Quality 與 Final 用 `opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
