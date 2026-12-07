<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: target-score-lock-reason

## Mode

`subagent-driven`

兩組實作**依序**派工（B 組的註解改動在 A 組改過的 `scoreboard-binding.ts` 之後才有意義，且兩組都在 `hardcodedHan` 守門範圍內，不並行），每組一個全新 Implementer：

| 組 | tasks | 內容 | 範圍 |
|---|---|---|---|
| A | §2 | 刪 `reason`／常數、允許清單收窄（兩個真紅燈＋一個 GREEN） | `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`、`scoreboard-binding.test.ts`、`nextjs-pickball/i18n/hardcoded-han-allowlist.ts`、`i18n/hardcoded-han-final.test.ts`、`i18n/hardcoded-han-matchmaker.test.ts` |
| B | §3 | 同步過時註解 | `packages/pickball-core/src/matchmaker/labels.ts`、`nextjs-pickball/components/matchmaker/RoundControls.tsx`、`RoundControls.test.tsx` |

每組完成後跑 Stage 1 → Stage 2；兩組都過後由 Final Code Review 一次看完整個 diff。
§1（對齊與查證）、§4.1～4.5 由 leader 自己執行；4.6（E2E gate）、4.7（preview，視需要）、4.8（verify）、4.9（合併封存）由 coordinator 執行。
**不用 git worktree**：在主 repo 的 `change/target-score-lock-reason` 分支上進行。
**本 change 有真紅燈**（design D6）：2.1、2.2 必須在 shell 實際看到紅燈並記下失敗數；其餘測試列是 regression guard 或 E2E 驗收，照實標註。**不得偽造紅燈**。
**實作期間不執行 E2E**：任何角色都不跑 `playwright test`（`--list` 除外）。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 分層、實作期間不執行 E2E、雙鎖、標註、範圍、授權改動的既有測試）。
2. **test-plan.md** 該組對應段落全文（含檔頭說明與指令驗收表）：A → `round-lifecycle` 全部五條、`i18n` 一條；B → 「無 delta 的整理項」與 `match-stage`「目標分數選擇器的鎖定委派與說明」。
3. **相關 spec 片段**：A 貼 `specs/round-lifecycle/spec.md` 的 ADDED 五條與 `specs/i18n/spec.md` 的 ADDED 一條全文；B 貼 `specs/match-stage/spec.md` 的「目標分數選擇器的鎖定委派與說明」全文。
4. **相關 design 片段**：
   - 共同：Context 表、Goals、Non-Goals、Decision D6、「既有測試檔變動清單」中屬於該組的列、Risks 全文。
   - A：Decision D1、D5。
   - B：Decision D7。
5. **既有介面**（指定以 Read 讀完的絕對路徑）：
   - A：`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`（第 215～270 行）、同目錄 `scoreboard-binding.test.ts`（第 1～40、555～730 行）、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/i18n/hardcoded-han-allowlist.ts`、同目錄 `hardcoded-han-final.test.ts`、`hardcoded-han-matchmaker.test.ts`、`hardcodedHan.test.ts`（第 160～200 行，過期與未涵蓋檢查）。
   - B：`/Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core/src/matchmaker/labels.ts`（第 30～45 行）、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/components/matchmaker/RoundControls.tsx`（第 95～106、292～302 行）、`RoundControls.test.tsx`（第 140～175、505～525 行）、`/Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core/CLAUDE.md`。
6. **「不給你」清單**：其他組的 tasks 與 design 片段、其他 capability spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change、`docs/**`、`followup-runbook-f1-f4.md`。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/target-score-lock-reason`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。**不要用 `pnpm --dir <root> --filter`**，cwd 不在 root 時會 No projects matched 且 exit 0。單檔測試：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不可加 `--`）。
b. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`（總數須維持 1027）。清 process 只 kill 路徑含本 repo 的 PID，**禁止 `pkill -f`**。
c. **真紅燈要真的**：2.1、2.2 寫完測試後**先執行、在 shell 看到失敗**再 commit，紀錄寫下失敗的 it 名稱與 failed／passed 數（預期見 tasks）；失敗原因必須是「回傳多了 `reason`」或「清單仍有該項」，不是語法或型別錯誤。regression guard 照實寫「加入即綠」。**不得以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
d. 改動 MUST 落在該組「範圍」欄的檔案內，逐字遵守 design 的定稿（D1、D5、D6、D7 與「既有測試檔變動清單」）。既有 it 名稱除 design D5 指定的那一個外一律不改；新增 it 只有「鎖定判定的回傳值只有 locked 欄位」一個。中英文可見文字、翻譯檔一律不動。
e. commit 訊息用 Conventional Commits、繁體中文（`test:`、`refactor:`、`chore:`、`docs:`）。註解只寫「為什麼」，繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。**commit 訊息不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。
f. 編輯器診斷不可信，一律以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準；B 組另跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core typecheck`。改動的前端檔 ESLint：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec eslint <檔案…>`，0 errors。
g. **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py。單檔或單目錄 vitest 不需鎖。
h. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
i. **SHALL NOT** 新增或升級任何相依；SHALL NOT 改動 `openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`followup-runbook-f1-f4.md`、`playwright.config.ts`、`messages/*.json`、`tests/e2e/**`、範圍外的任何檔案；SHALL NOT 執行 `openspec archive`。需要時回報 `BLOCKED`。
j. 派出 subagent 之後 leader 不可結束回合；脈絡將盡就在派下一個角色**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：改法、行號與預期紅燈數都已在 design 定稿並經 propose 實測，sonnet 足以照稿實作；使用者規定實作不得用 haiku。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - 2.1、2.2 的失敗數或失敗原因與 tasks 預期不同
  - GREEN 後出現 design 未列的 tsc 錯誤或其他測試轉紅
- **self-review checklist**（結果記入該組最後一個 task 的紀錄）：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat` 的檔案 ⊆ 該組範圍
  - [ ] A：2.1、2.2 各有 shell 紅燈紀錄（失敗 it 名稱與數字）；GREEN 在單一 commit 同時改 `scoreboard-binding.ts` 與允許清單
  - [ ] tsc（A：根目錄；B：根目錄＋核心 `typecheck`）exit 0；改動的前端檔 ESLint 0 errors；該組相關測試全綠
  - [ ] A：test-plan 指令驗收「欄位與常數已清除」「允許清單已收窄」皆無輸出
  - [ ] B：只改註解，`git diff -U0` 不含非註解行

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 delta Scenario、test-plan 與「既有測試檔變動清單」檢查越界與遺漏，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 該組每個 Scenario 與 test-plan 列都有對應改動或驗收，it 名稱與 delta「驗收」逐字相同
  - [ ] RED 對應正確的 Scenario；紅燈紀錄真實（失敗原因是行為差異，不是語法或型別錯誤）
  - [ ] 沒有做 spec 沒要求的事（例如改了鎖定條件、動了 E2E、刪了其他允許項目、改了翻譯檔）
  - [ ] GREEN 只滿足 RED，沒有碰無關 Requirement
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：需判斷 `toStrictEqual` 與 `Object.keys` 斷言的強度、型別收窄對呼叫端的連動、註解與翻譯 key 的一致性，最強模型最能抓到遺漏。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] A：`TargetScoreLockResult` 與其 JSDoc 一致；回傳寫法簡潔且未改判定邏輯；8 處斷言改寫後不弱於原本；新 it 的兩種情境各自有意義；允許清單只少一項
  - [ ] B：`labels.ts` JSDoc 與 `packages/pickball-core/CLAUDE.md`、翻譯 key 一致；`RoundControls` 註解引用的 Requirement 名稱存在於 delta
  - [ ] 改動符合所在檔案既有格式（tab 縮排、雙引號、分號）
- **SHALL NOT**：重新爭論規格或 design 已定的取捨（例如 `{ locked }` 而非裸布林、三步寫法）。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **when**：§2、§3 勾完、4.1～4.4 指令驗收完成後一次。
- **review checklist**：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact＋本 change 的 openspec 目錄；主 spec、schemas、`docs/`、runbook、lockfile、`playwright.config.ts`、`messages/*.json`、`tests/e2e/**` 無改動
  - [ ] 兩組寫法一致（註解語氣、引用的 Requirement 名稱）；沒有跨組重複
  - [ ] 單元測試檔數／測試數與 environment.md「完成後預期值」相同；`--list` 1027
  - [ ] delta spec 與實作一致；各 delta Requirement 本文 ≤ 500 字；tasks 對真紅燈與 regression guard 的標註與紀錄一致
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現行號、原文、使用者數或允許清單內容與 design 不符 → 停止回報 coordinator，不得自行改寫修法或 delta
  - 2.1、2.2 沒有紅燈（或紅燈數、原因與預期不同）→ 停止回報，不得改斷言遷就
  - 需要動到範圍外檔案、翻譯檔或 E2E → 停止回報（範圍變更）

## Model selection principle

用能勝任該角色的最弱模型；Implementer 與 Spec Reviewer 用 `sonnet`，Code-Quality 與 Final 用 `opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
