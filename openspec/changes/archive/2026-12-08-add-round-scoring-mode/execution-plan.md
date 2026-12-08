<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: add-round-scoring-mode

## Mode

`subagent-driven`

**前提**：`add-rally-scoring-mode` 已合併封存（tasks 1.2 核對）。

四組實作**依序**派工（後一組依賴前一組的型別與行為），每組一個全新 Implementer：

| 組 | tasks | 內容 | 範圍 |
|---|---|---|---|
| A | §2、§3、§7 | 回合欄位與相容、`createRound`、`setScoringMode`；後端雲端保存測試 | `packages/pickball-core/src/matchmaker/{round-types,round}.ts`、`nextjs-pickball/lib/matchmaker/{round-types,round,backup}.test.ts`、design「既有測試檔變動清單」中因 `Round` 型別報錯的 fixture（各補一行）、`hono-pickball/test/matchmaker-round.test.ts` |
| B | §4、§5 | 本輪設定、兩個回合 store、對戰頁選擇器與接線、`matchStage` 文案 | `nextjs-pickball/lib/matchmaker/{round-settings,round-store-failure}.ts`、`round-settings.test.ts`、`nextjs-pickball/hooks/{useRoundStore,useRemoteRoundStore}.ts` 與其測試、`nextjs-pickball/components/matchmaker/RoundControls.tsx` 與兩個測試、`nextjs-pickball/app/[locale]/matchmaker/page.tsx`、`nextjs-pickball/messages/{zh-TW,en}.json`、因介面多一個方法而需補替身的既有測試 |
| C | §6 | seed 帶入計分方式、綁定計分板唯讀文字 | `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 與其測試、`nextjs-pickball/components/scoreboard/ScoreboardSetup.tsx`、`ScoreboardSetup.test.tsx`、`ScoreboardSetup.en.test.tsx`、`nextjs-pickball/messages/{zh-TW,en}.json` |
| D | §8 | 撰寫 E2E（不執行） | `nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`、`nextjs-pickball/tests/e2e/i18n/matchmaker-play.spec.ts` |

每組完成後跑 Stage 1 → Stage 2；四組都過後由 Final Code Review 一次看完整個 diff。
§1、9.1～9.5 由 leader 自己執行；9.6～9.9 由 coordinator 執行。
**不用 git worktree**：在主 repo 的 `change/add-round-scoring-mode` 分支上進行。
**實作期間不執行 E2E**：任何角色都不跑 `playwright test`（`--list` 除外）。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明。
2. **test-plan.md** 該組對應段落全文（含檔頭說明）：A → `round-lifecycle` 的「計分方式為每輪設定」「開始計分後鎖定本輪計分方式」「回合計分方式欄位的向後相容」；B → `round-lifecycle` 的「回合 store 的計分方式入口」與 `match-stage` 的「計分方式選擇器」「計分方式選擇器的鎖定與變更委派」「本輪設定的計分方式跟隨目前回合」「計分方式選擇器依語系呈現」的 unit 列；C → `match-stage` 的「計分板入口的 seed 帶入該輪計分方式」unit 列與 `scoreboard` 全段 unit 列；D → 全部 e2e 列與「指令驗收」的 E2E 載入列。
3. **相關 spec 片段**：本 change `specs/` 下該組對應的 Requirement 全文（對應關係同上）；D 貼三份 delta spec 全文。
4. **相關 design 片段**：
   - 共同：Context（含第一段前提與現況表）、Goals、Non-Goals、Decision D8、「既有測試檔變動清單」、Risks 全文。
   - A：Decision D1、D2。
   - B：Decision D3、D4、D5、D7。
   - C：Decision D6、D7。
   - D：Decision D5、D6、D7。
5. **既有介面**（指定以 Read 讀完的絕對路徑）：
   - A：`/Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core/src/matchmaker/round-types.ts`、同目錄 `round.ts`（`CreateRoundInput`、`createRound`、`setTargetScore`、`setTimerDuration`、`resetIncompleteMatches`、`swapMatchPlayer`）；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/lib/matchmaker/round-types.test.ts`、`round.test.ts`、`backup.test.ts`；`/Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball/test/matchmaker-round.test.ts`、`test/helpers/matchmaker-fixtures.ts`；`/Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core/CLAUDE.md`。
   - B：`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/lib/matchmaker/round-settings.ts`、`round-store-failure.ts`；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/hooks/useRoundStore.ts`、`useRemoteRoundStore.ts` 與兩者的測試檔中 `setTargetScore` 相關段落；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/components/matchmaker/RoundControls.tsx`、`RoundControls.test.tsx`、`RoundControls.en.test.tsx`；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/app/[locale]/matchmaker/page.tsx`；兩個翻譯檔的 `matchStage.controls` 區段；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/CLAUDE.md` 的 TDD 與多語系兩節。
   - C：`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`（`buildMatchSlotSeed`、`ensureMatchSlot`）與其測試；`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/components/scoreboard/ScoreboardSetup.tsx`、`ScoreboardSetup.test.tsx`、`ScoreboardSetup.en.test.tsx`；兩個翻譯檔的 `scoreboard.setup` 區段。
   - D：`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/tests/e2e/i18n/matchmaker-play.spec.ts`、B 與 C 組完成後的 `RoundControls.tsx`、`ScoreboardSetup.tsx`。
6. **「不給你」清單**：其他組的 tasks 與 design 片段、其他 capability 的主 spec、過去 change 的 artifact（含已封存的 `add-rally-scoring-mode`）、overview.md、`openspec/changes/` 下其他 change、`docs/**`。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/add-round-scoring-mode`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。**不要用 `pnpm --dir <root> --filter`**，cwd 不在 root 時會 No projects matched 且 exit 0。單檔測試：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不可加 `--`）。
b. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`。清 process 只 kill 路徑含本 repo 的 PID，**禁止 `pkill -f`**。
c. **真紅燈要真的**：標「真紅燈」的 it 寫完後**先執行、在 shell 看到失敗**再 commit，紀錄寫下失敗的 it 名稱與 failed／passed 數（預期見 tasks）；失敗原因必須是行為不存在或行為差異（含「不是函式」的執行期 TypeError），不是語法或 tsc 型別錯誤。regression guard 照實寫「加入即綠」。**不得以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
d. **每個 commit 都必須 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0**（主 repo 的 Stop hook 會擋）；RED 的寫法照 tasks 指定（未標型別的物件、展開運算、`import * as` 後轉型）；GREEN 之後把轉型改回直接匯入或直接呼叫。
e. 改動 MUST 落在該組「範圍」欄的檔案內，逐字遵守 design 的定稿。**既有 fixture 只補 `scoringMode: "sideOut"` 一行**；既有 it／test 的名稱與斷言一律不改。發球得分制的行為與畫面文字不得改變。
f. commit 訊息用 Conventional Commits、繁體中文（`test:`、`feat:`、`refactor:`、`chore:`、`docs:`）。註解只寫「為什麼」，繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。**commit 訊息不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。
g. 編輯器診斷不可信，一律以 tsc 的 exit code 為準；A 組另跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core typecheck` 與 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball typecheck`。改動的前端檔 ESLint：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec eslint <檔案…>`，0 errors。
h. **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py。單檔或單目錄 vitest 不需鎖。
i. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
j. **SHALL NOT** 新增或升級任何相依；SHALL NOT 新增核心錯誤碼（`packages/pickball-core/src/api/errors.ts` 不改）；SHALL NOT 改動 `openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`playwright.config.ts`、`hono-pickball/src/**`、範圍外的任何檔案；SHALL NOT 執行 `openspec archive`。需要時回報 `BLOCKED`。
k. 使用者可見文字一律經翻譯檔（兩個語系同一個 key），元件內不寫死中文或英文；不得新增 `i18n/hardcoded-han-allowlist.ts` 的項目。核心的中文訊息只加在 `round.ts`（已是允許清單的永久項目）。
l. 派出 subagent 之後 leader 不可結束回合；脈絡將盡就在派下一個角色**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：欄位、函式形態、文案與測試名稱都已在 design 與 test-plan 定稿，且每一項都有現成的目標分數寫法可比照；使用者規定實作不得用 haiku。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - 真紅燈的失敗數或失敗原因與 tasks 預期不同
  - GREEN 後出現 design 未列的 tsc 錯誤或既有測試轉紅
  - B 組：雲端 store 的 `commit` 重播寫法與 `setTargetScore` 不能直接比照
  - D 組：既有 E2E 的種子或輔助函式無法直接沿用
- **self-review checklist**（結果記入該組最後一個 task 的紀錄）：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat` 的檔案 ⊆ 該組範圍
  - [ ] 每個真紅燈都有 shell 紅燈紀錄（失敗 it 名稱與數字）；每個 commit tsc exit 0；GREEN 後沒有殘留的轉型取用
  - [ ] 既有 it 數量不減、斷言未改；既有 fixture 的差異只有新增 `scoringMode` 行
  - [ ] A：`setScoringMode` 不帶 `errorCode`；核心錯誤碼測試仍為 28 個
  - [ ] B、C：兩個翻譯檔 key 集合一致；元件內無寫死文字
  - [ ] D：只跑 `--list`，總數為 1.1 的值 ＋21

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 delta Scenario、test-plan 與「既有測試檔變動清單」檢查越界與遺漏，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 該組每個 Scenario 與 test-plan 列都有對應測試，it／test 名稱與 delta「驗收」逐字相同
  - [ ] RED 對應正確的 Scenario；紅燈紀錄真實；regression guard 沒有被寫成真紅燈
  - [ ] 以 `git diff -U0` 檢查既有 fixture 檔：差異只有新增 `scoringMode: "sideOut"` 的行
  - [ ] 沒有做 spec 沒要求的事（例如新增錯誤碼、改了鎖定條件、讓 `setup` 的槽被覆寫、動了歷史或積分）
  - [ ] GREEN 只滿足 RED，沒有碰無關 Requirement
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：需判斷預設值策略與 `targetScore` 的差異是否說明清楚、store 的重播寫法是否正確、鎖定判定是否只有一個來源，最強模型最能抓到遺漏。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] A：`.default("sideOut")` 的註解說明為何與 `targetScore` 不同；常數由 schema 推導；`setScoringMode` 為純函式且不修改原回合
  - [ ] B：`locked` 只有一個來源（同一次 `isTargetScoreLocked` 呼叫）；radiogroup 的 `aria-checked`、roving `tabIndex`、`disabled`；雲端 store 的重播函式在回合被換掉時回傳 `null`
  - [ ] C：seed 的欄位與 `createInitialState` 的 overrides 一致；唯讀文字條件用 if/else
  - [ ] D：E2E 不寫死文案、不用固定等待
  - [ ] 改動符合所在檔案既有格式（tab 縮排、雙引號、分號）
- **SHALL NOT**：重新爭論規格或 design 已定的取捨（例如不配錯誤碼、重用 `isTargetScoreLocked`、不修 `setup` 槽）。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **when**：§2～§8 勾完、9.1～9.4 指令驗收完成後一次。
- **review checklist**：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact＋design「既有測試檔變動清單」＋本 change 的 openspec 目錄；`hono-pickball/src`、`packages/pickball-core/src/api`、主 spec、schemas、`docs/`、lockfile、`playwright.config.ts` 無改動
  - [ ] 四組之間命名一致（`scoringMode`、`RoundScoringMode`、`setScoringMode`、翻譯 key）；回合與計分板兩側的值域以測試耦合、執行期互不 import
  - [ ] 單元測試檔數／測試數與 environment.md「完成後預期值」相同；`--list` ＋21
  - [ ] delta spec 與實作一致；tasks 對真紅燈與 regression guard 的標註與紀錄一致
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現 `add-rally-scoring-mode` 尚未合併封存，或其實際介面與 design Context 的前提不同 → 停止回報 coordinator
  - 真紅燈沒有紅（或失敗數、原因與預期不同）→ 停止回報，不得改斷言遷就
  - 清單與規則之外的既有測試需要修改，或既有 fixture 需要補一行以外的改動 → 停止回報（範圍變更）
  - 需要新增核心錯誤碼或改動 `hono-pickball/src/**` 才能完成 → 停止回報
  - `/tmp/lock-fast.sh` 或 `/tmp/heavy-lock.sh` 不存在 → 停止回報，不得略過雙鎖

## Model selection principle

用能勝任該角色的最弱模型；Implementer 與 Spec Reviewer 用 `sonnet`，Code-Quality 與 Final 用 `opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
