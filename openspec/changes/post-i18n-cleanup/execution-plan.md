<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: post-i18n-cleanup

## Mode

`subagent-driven`

三組實作**依序**派工（B 組的 `labels.ts` 註解與 A 組都在 `i18n` 守門測試的掃描範圍內，C 組獨立但沿用同一分支，不並行），每組一個全新 Implementer：

| 組 | tasks | 內容 | 範圍 |
|---|---|---|---|
| A | §2 | 允許清單 `removeIn` 收窄、`toSample` 索引 | `nextjs-pickball/i18n/hardcoded-han-allowlist.ts`、`i18n/hardcodedHan.test.ts`、`i18n/hardcoded-han-{core,guide,matchmaker-data,quiz,scoreboard}.test.ts`、`i18n/core-error-messages.test.ts` |
| B | §3 | `ServeIndicator` directive、核心 `labels.ts`、過時註解、英文頁 console 檢查 | `nextjs-pickball/components/scoreboard/ServeIndicator.tsx`、`packages/pickball-core/src/matchmaker/labels.ts`、`nextjs-pickball/tests/e2e/specs/matchmaker-data-transfer.spec.ts`、`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`、`nextjs-pickball/tests/e2e/i18n/tour.spec.ts` |
| C | §4 | 後端 `code` 斷言 | `hono-pickball/test/matchmaker-score.test.ts` |

每組完成後跑 Stage 1 → Stage 2；三組都過後由 Final Code Review 一次看完整個 diff。
§1（對齊與查證）、§5（文件）、§6.1～6.5 由 leader 自己執行；6.6（E2E gate）、6.7（preview，視需要）、6.8（verify）、6.9（合併封存）由 coordinator 執行。
**不用 git worktree**：在主 repo 的 `change/post-i18n-cleanup` 分支上進行。
**本 change 沒有真紅燈**（design D11）：測試列一律標 regression guard、E2E 驗收（合併前 gate）或不適用 TDD，**不得偽造紅燈**。
**實作期間不執行 E2E**：任何角色都不跑 `playwright test`（`--list` 除外）。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 分層、實作期間不執行 E2E、雙鎖、標註、範圍、授權改動的既有測試）。
2. **test-plan.md** 該組對應段落全文（含檔頭說明與指令驗收表）：A → 「允許清單的最終狀態（MODIFIED）」與「無 delta 的整理項」表中 `core-error-messages.test.ts` 列；B → 「英文首頁與互動體驗頁在瀏覽器中沒有 console 錯誤（ADDED）」與「無 delta 的整理項」表中 `ServeIndicator`、`labels.ts`、`matchmaker-data-transfer` 三列及 D2 指令驗收表；C → 「無 delta 的整理項」表中後端 6 列。
3. **相關 spec 片段**：A、B 各貼 `specs/i18n/spec.md` 中該組的 Requirement 全文；C 貼主 spec `openspec/specs/user-data-sync/spec.md` 的「錯誤回應附帶核心錯誤碼」本文（第 1581 行起至下一個 Requirement 前）。
4. **相關 design 片段**：
   - 共同：Context 首表中該組各列、Goals、Non-Goals、Decision D11、「既有測試檔變動清單」中屬於該組的列、Risks 全文。
   - A：Decision D5、D9；Context 第 6 列與 Decision D6（讓 Implementer 知道過期檢查**不改**）。
   - B：Decision D1、D2、D4、D7；Open Questions 3。
   - C：Decision D8。
5. **既有介面**（指定以 Read 讀完的絕對路徑）：
   - A：`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/i18n/hardcoded-han-allowlist.ts`、同目錄 `hardcodedHan.test.ts`、`hardcoded-han-final.test.ts`、五個 `hardcoded-han-*.test.ts`、`core-error-messages.test.ts`。
   - B：`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/components/scoreboard/ServeIndicator.tsx`、`TeamPanel.tsx`（directive 格式範本）、`/Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core/src/matchmaker/labels.ts`、`/Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core/CLAUDE.md`、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/tests/zh-text/csv-vocabulary.ts`、`tests/e2e/specs/matchmaker-data-transfer.spec.ts` 第 1～20 行、`tests/e2e/i18n/guide.spec.ts`、`tests/e2e/i18n/tour.spec.ts`、`tests/e2e/i18n/quiz.spec.ts` 第 15～45 行（既有 console 檢查寫法）。
   - C：`/Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball/test/matchmaker-score.test.ts`、`/Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball/src/matchmaker/score-repository.ts`、`/Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball/test/matchmaker-score-error-code.test.ts`。
6. **「不給你」清單**：其他組的 tasks 與 design 片段、其他 capability spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change、`docs/**`、`followup-runbook-f1-f4.md`。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/post-i18n-cleanup`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。**不要用 `pnpm --dir <root> --filter`**，cwd 不在 root 時會 No projects matched 且 exit 0。單檔測試：前端 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`、後端 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball test --run test/<檔>.test.ts`（`--run` 前不可加 `--`）。
b. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；改過的 E2E 只做載入檢查：tsc exit 0，加上 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`（總數須維持 1027）。清 process 只 kill 路徑含本 repo 的 PID，**禁止 `pkill -f`**。
c. **本 change 沒有真紅燈**：regression guard 照實寫「加入即綠」並記下執行結果（檔數／測試數）；**不得以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
d. 改動 MUST 落在該組「範圍」欄的檔案內，逐字遵守 design 的定稿（D1～D10 與「既有測試檔變動清單」）。既有 test／it 名稱一律不改；不新增 it／test。中英文可見文字、翻譯檔、允許清單的資料陣列一律不動。
e. commit 訊息用 Conventional Commits、繁體中文（`test:`、`refactor:`、`chore:`、`docs:`、`test(e2e):`）。註解只寫「為什麼」，繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。**commit 訊息不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。
f. 編輯器診斷不可信，一律以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準；B 組另跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core typecheck`，C 組另跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball typecheck`（Stop hook 查不到兩者的 `test/`）。改動的前端檔 ESLint：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec eslint <檔案…>`，0 errors。
g. **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py。單檔 vitest 不需鎖。
h. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。後端測試在受限沙箱噴 `listen EPERM 127.0.0.1` 屬環境限制，放行後重跑。
i. **SHALL NOT** 新增或升級任何相依；SHALL NOT 改動 `openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`followup-runbook-f1-f4.md`、`playwright.config.ts`、`messages/*.json`、`nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`（D3 移出）、範圍外的任何檔案。需要時回報 `BLOCKED`。
j. 派出 subagent 之後 leader 不可結束回合；脈絡將盡就在派下一個角色**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：每項改法與行號都已在 design 定稿，sonnet 足以照稿實作；使用者規定實作不得用 haiku。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - A 組收窄型別後出現 design「盤點過、不需改的既有測試」以外的 tsc 錯誤
  - 任何 regression guard 加入後不是綠燈（代表實作與 design 查證不符）
- **self-review checklist**（結果記入該組最後一個 task 的紀錄）：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat` 的檔案 ⊆ 該組範圍
  - [ ] regression guard 照實標註「加入即綠」與執行結果；沒有宣稱紅燈
  - [ ] tsc（三段）exit 0；改動的前端檔 ESLint 0 errors；該組相關測試檔全綠
  - [ ] A：test-plan 指令驗收「change id 已清除」無輸出；允許清單資料陣列 diff 為 0 行
  - [ ] B：D2 指令驗收「4 個常數零引用」無輸出；`labels.ts` 保留常數的字串值 diff 為 0；`--list` 1027
  - [ ] C：只新增斷言行，沒有改動既有斷言與 it 名稱

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 delta Scenario 與「既有測試檔變動清單」檢查越界與遺漏，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 該組每個 Scenario 與 test-plan 列都有對應改動或指令驗收，test／it 名稱與 test-plan 逐字相同（且與改動前相同）
  - [ ] 沒有做 spec 沒要求的事（例如：A 組改過期檢查邏輯、B 組刪了仍有使用者的常數或預建 console 白名單、C 組改 `src/**`）
  - [ ] 沒有任何 task 宣稱真紅燈；regression guard 有執行紀錄
  - [ ] 可見文字、翻譯檔、允許清單資料未改
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：需判斷型別收窄對既有測試的連動、`not.toHaveProperty` 與 `toEqual` 的差異、E2E 錯誤收集的完整性，最強模型最能抓到遺漏。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] A：`removeIn` 型別與 JSDoc 一致；5 個測試改寫後斷言集合不弱於原本；`toSample` 訊息含索引且呼叫處未改
  - [ ] B：`labels.ts` 新 JSDoc 與 `packages/pickball-core/CLAUDE.md`、翻譯 key 一致；E2E 斷言涵蓋 console 與 `pageerror` 兩種來源，訊息可讀
  - [ ] C：斷言放在 `expect(result.kind)` 之後、與同檔既有寫法一致
  - [ ] 改動符合所在檔案既有格式（tab 縮排、雙引號、分號）
- **SHALL NOT**：重新爭論規格或 design 已定的取捨（例如不預建白名單、移出 `reason`）。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **when**：§2～§5 勾完、6.1～6.4 指令驗收完成後一次。
- **review checklist**：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact＋本 change 的 openspec 目錄；主 spec、schemas、`docs/`、runbook、lockfile、`playwright.config.ts`、`messages/*.json`、`scoreboard-binding.ts` 無改動
  - [ ] 三組寫法一致（例如註解語氣、測試訊息格式）；沒有跨組重複
  - [ ] 單元測試檔數／測試數與 environment.md「完成後預期值」相同；`--list` 1027
  - [ ] delta spec 與實作一致；各 Requirement 本文 ≤ 500 字；`nextjs-pickball/CLAUDE.md` 與實作一致
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現行號、原文、使用者數或翻譯 key 與 design 不符 → 停止回報 coordinator，不得自行改寫修法或 delta
  - 任何 regression guard 加入後轉紅 → 停止回報（代表 design 查證錯誤或實作有回歸，不得改斷言遷就）
  - 需要動到範圍外檔案、翻譯檔、允許清單資料或 `scoreboard-binding.ts` → 停止回報（範圍變更）

## Model selection principle

用能勝任該角色的最弱模型；Implementer 下限 `sonnet`、審查 `sonnet`／`opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
