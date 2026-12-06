<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: e2e-timing-stability

## Mode

`subagent-driven`

本 change 只有一組實作，派一個全新 Implementer 完成 §2，單一 commit（`test(e2e):`）：

| 組 | tasks | 內容 | 範圍 |
|---|---|---|---|
| A | §2 | 三個既有測試檔各一行的逾時與重試修正 | `nextjs-pickball/tests/e2e/i18n/metadata.spec.ts`、`nextjs-pickball/tests/e2e/specs/tour.spec.ts`、`nextjs-pickball/tests/e2e/helpers/user-data.ts` |

組完成後跑 Stage 1 → Stage 2，再由 Final Code Review 一次看完整個 diff。§1、§3.1～3.4 由 leader 自己執行；3.5（E2E gate）、3.6（verify）、3.7（合併封存）由 coordinator 執行。
**不用 git worktree**：在主 repo 的 `change/e2e-timing-stability` 分支上進行。
**沒有 RED**：三項皆為 `tests/**` 測試基礎建設（TDD 例外層），以 regression guard／E2E 驗收（合併前 gate）驗證；任何角色不得安排或宣稱紅燈，**不得以改斷言、縮短逾時等方式偽造紅燈**。
**實作期間不執行 E2E**：任何角色都不跑 `playwright test`（`--list` 除外）。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md §2 完整文字**，連同檔頭全部說明（TDD 例外、實作期間不執行 E2E、雙鎖、標註、範圍、授權改動的既有測試）。
2. **test-plan.md** 全文（含檔頭說明與「指令驗收」表）。
3. **相關 spec 片段**：`specs/dev-workflow/spec.md` 的 delta 全文。
4. **相關 design 片段**：Context 表、Goals、Non-Goals、Decision「T1」「T2」「T3」三節全文、「既有測試檔變動清單」、「Context7 查證」、Risks 全文。
5. **既有介面**：指定以 Read 讀取三個改動檔的絕對路徑並要求讀完；另讀 `nextjs-pickball/tests/e2e/i18n/seo.spec.ts` 第 40～63 行（`test.setTimeout(120_000)` 的既有寫法）。
6. **「不給你」清單**：其他 capability spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change、`docs/**`、`followup-runbook-f1-f4.md`、design「同模式盤點」（排除項不在本組範圍）。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/e2e-timing-stability`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。**不要用 `pnpm --dir <root> --filter`**，cwd 不在 root 時會 No projects matched 且 exit 0。
b. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；改過的 E2E 檔只做載入檢查：tsc exit 0，加上 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`。清 process 只 kill 路徑含本 repo 的 PID，**禁止 `pkill -f`**。
c. **沒有紅燈**：本組以 regression guard／E2E 驗收（合併前 gate）標註；不得寫「看到紅燈」，不得暫改斷言或逾時製造失敗。
d. 改動 MUST 恰為 design「既有測試檔變動清單」三列：`metadata.spec.ts` test 內第一行加 `test.setTimeout(120_000);`；`tour.spec.ts` 第 38 行改為 `await expect(page).toHaveURL(/\/tour$/, { timeout: 15_000 });`；`user-data.ts` 第 51 行改為 `const response = await request.get("/api/session", { maxRetries: 1 });`。`user-data.ts` 的 JSDoc 可補一句「只對 ECONNRESET 重試一次」的原因；`metadata.spec.ts`、`tour.spec.ts` 比照 `seo.spec.ts` 不加註解。test 名稱、斷言、匯入與其他行一律不動；不新增函式、try／catch 或常數。
e. 一個 commit：`test(e2e): …`（Conventional Commits、繁體中文）。註解只寫「為什麼」，用繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。**commit 訊息不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。
f. 編輯器診斷不可信，一律以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準。改動檔 ESLint：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec eslint <檔案>`，0 errors。
g. **重負載雙鎖**（全套 eslint、全套 vitest）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py。
h. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
i. **SHALL NOT** 新增或升級任何相依；SHALL NOT 改動 `openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`followup-runbook-f1-f4.md`、`playwright.config.ts`、產品程式碼、後端與核心套件、三個授權檔以外的任何測試檔。需要時回報 `BLOCKED`。
j. 派出 subagent 之後 leader 不可結束回合；脈絡將盡就在派下一個角色**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：三處一行修改、寫法已在 design 定稿，sonnet 足以勝任；使用者規定實作不得用 haiku。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - tsc 在改動後失敗且原因不明（例如 `maxRetries` 型別不符）
- **self-review checklist**（結果記入 tasks.md 2.2 紀錄）：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --numstat -- nextjs-pickball` 恰為三檔：`metadata.spec.ts` 1／0、`tour.spec.ts` 1／1、`user-data.ts` 1／1（JSDoc 補句時另計）
  - [ ] 三處文字與派工單 d 逐字相同
  - [ ] `pnpm -r exec tsc --noEmit` exit 0；三檔 ESLint 0 errors；`playwright test --list` 為 1019 tests in 50 files

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 delta Requirement 三點與 design 定稿、檢查越界，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] Requirement 三點各有對應改動，數值為 120 秒、15 秒、`maxRetries: 1`
  - [ ] 沒有做 spec 沒要求的事：無其他檔案、無 try／catch、無新常數或 helper、`playwright.config.ts` 未動
  - [ ] tasks 標註誠實：沒有宣稱紅燈，2.1 標 regression guard／E2E 驗收（合併前 gate）
  - [ ] test 名稱與數量不變（`--list` 1019）
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：需判斷逾時數值與重試選項的語意是否正確（`maxRetries` 只重試 `ECONNRESET`、非 2xx 不受影響、`test.setTimeout` 作用於目前 test），最強模型最能抓到誤用。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] `test.setTimeout` 位於 test 本體開頭（不是 describe 層或 hook），與 `seo.spec.ts` 一致
  - [ ] `maxRetries` 用在 `GET /api/session`，沒有擴散到 PUT／POST 等非冪等請求；以本機 `playwright-core` 型別確認選項名稱
  - [ ] 改動行符合所在檔案既有格式（tab 縮排、雙引號、數字分隔底線）
  - [ ] JSDoc／註解（若有）只寫原因、繁體中文
- **SHALL NOT**：重新爭論規格或數值。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **when**：§2 勾完、§3.1～3.3 指令驗收完成後一次。
- **review checklist**：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact＋本 change 的 openspec 目錄；主 spec、schemas、`docs/`、runbook、lockfile、`playwright.config.ts` 無改動
  - [ ] 單元測試數與 1.1 基線相同；`--list` 1019
  - [ ] delta spec 與實作一致；ADDED 本文 ≤ 500 字
  - [ ] design 的「同模式盤點」排除項確實未被改動
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現行號或原文與 design「Context」「既有測試檔變動清單」不符，或 Context7 查證與 design 結論不同 → 停止回報 coordinator，不得自行改寫 delta 或修法
  - 需要修改第四個測試檔、`playwright.config.ts` 或產品程式碼 → 停止回報（範圍變更）

## Model selection principle

用能勝任該角色的最弱模型；Implementer 下限 `sonnet`、審查 `sonnet`／`opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
