<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: guide-rule-errata

## Mode

`subagent-driven`

實作只有一組（A 組，§2），由一個全新 Implementer 連續完成 RED → GREEN → REFACTOR；完成後跑 Stage 1 → Stage 2，再由 Final Code Review 看完整 diff。

| 組 | tasks | 內容 | 範圍 |
|---|---|---|---|
| A | §2 | 三個新 it（真紅燈）＋`court-04` 結構守門；改四個內容檔並同 commit 更新中文首頁快照 | `nextjs-pickball/data/quiz/questions.rules.test.ts`、`nextjs-pickball/messages/guide-rules.test.ts`、`nextjs-pickball/data/quiz/questions.ts`、`questions.en.ts`、`nextjs-pickball/messages/zh-TW.json`、`en.json`、`nextjs-pickball/app/[locale]/__snapshots__/page.zh-text.test.tsx.snap` |

§1（對齊與查證）、3.1～3.5 由 leader 自己執行；3.6（E2E gate 與中文可見文字比對）、3.7（preview，視需要）、3.8（verify）、3.9（合併封存）由 coordinator 執行。
**不用 git worktree**：在主 repo 的 `change/guide-rule-errata` 分支上進行。
**本 change 有真紅燈**（design D3）：2.1 必須在 shell 實際看到 3 failed 並記下；其餘測試列是 regression guard、快照更新或 E2E 驗收，照實標註。**不得偽造紅燈**。
**實作期間不執行 E2E**：任何角色都不跑 `playwright test`（`--list` 除外）。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 分層、實作期間不執行 E2E、雙鎖、標註、範圍、授權改動的既有測試）。
2. **test-plan.md** 全文（只有兩個 capability，量小）。
3. **相關 spec 片段**：`specs/quiz/spec.md` 與 `specs/pickleball-guide-page/spec.md` 全文。
4. **相關 design 片段**：Context、Goals、Non-Goals、「查證依據」、「中英對照表」全文、Decision D1、D3、D4、「既有測試檔變動清單」（含斷言片段表）、Risks。
5. **既有介面**（指定以 Read 讀完的絕對路徑）：`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/data/quiz/questions.rules.test.ts`（全檔）、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/messages/guide-rules.test.ts`（全檔）、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/data/quiz/questions.ts`（第 68～82 行）、`questions.en.ts`（第 37～51 行）、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/messages/zh-TW.json` 與 `en.json`（第 255～281 行）、`/Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/app/[locale]/page.zh-text.test.tsx`。
6. **「不給你」清單**：overview.md、execution-plan 以外的其他 change artifact、`openspec/changes/` 下其他 change、其他 capability spec、`docs/**`、`followup-runbook-f1-f4.md`。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/guide-rule-errata`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。**不要用 `pnpm --dir <root> --filter`**，cwd 不在 root 時會 No projects matched 且 exit 0。單檔測試：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不可加 `--`）。
b. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`（總數須維持 1027）。清 process 只 kill 路徑含本 repo 的 PID，**禁止 `pkill -f`**。
c. **真紅燈要真的**：2.1 寫完測試後**先執行、在 shell 看到失敗**再 commit，紀錄寫下失敗的 it 名稱與 failed／passed 數（預期 3 failed／18 passed）；失敗原因必須是「缺少新片段」（`expected false to be true`），不是語法或型別錯誤。regression guard 照實寫「加入即綠」。**不得以改斷言、暫時改內容再改回等 mutation 方式製造或宣稱紅燈**。
d. 改動 MUST 落在該組「範圍」欄的檔案內，**逐字**照 design「中英對照表」定稿與斷言片段表；全形標點、`—`（U+2014）、ASCII 撇號照錄。既有 it 名稱與斷言一律不改（`multipleChoiceIds` 加 `'court-04'` 除外）；新增 it 只有 design 列的三個。翻譯檔只改 `guide.scoring.tip`、`guide.fouls.p2` 兩個 key 的值，題庫只改 `court-04` 的 `explanation`。
e. commit 訊息用 Conventional Commits、繁體中文（`test:`、`fix:`、`chore:`、`docs:`）。註解只寫「為什麼」，繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。**commit 訊息不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。
f. 編輯器診斷不可信，一律以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準。改動的前端檔 ESLint：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec eslint <檔案…>`，0 errors。
g. **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py。單檔或單目錄 vitest 不需鎖。
h. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
i. **SHALL NOT** 新增或升級任何相依；SHALL NOT 改動 `openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`followup-runbook-f1-f4.md`、`playwright.config.ts`、`tests/e2e/**`、範圍外的任何檔案；SHALL NOT 執行 `openspec archive`。需要時回報 `BLOCKED`。
j. 派出 subagent 之後 leader 不可結束回合；脈絡將盡就在派下一個角色**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：定稿、斷言片段與預期紅燈數都已在 design 定稿並經 propose 實測，sonnet 足以照稿實作；使用者規定實作不得用 haiku。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - 2.1 的失敗數或失敗原因與 tasks 預期不同
  - GREEN 後出現 design 未列的測試轉紅，或快照機械比對不相符
- **self-review checklist**（結果記入 2.3 的紀錄）：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat -- nextjs-pickball` 的檔案恰為範圍欄 7 檔
  - [ ] 2.1 有 shell 紅燈紀錄（失敗 it 名稱與數字）；GREEN 在單一 commit 同時改四個內容檔與快照
  - [ ] 快照機械比對 `True`，`emphasis`、`ariaLabels` 無差異
  - [ ] 定稿與 design 中英對照表逐字相同（以 python 讀 JSON／題庫比對）
  - [ ] tsc exit 0；改動的 `.ts` 檔 ESLint 0 errors

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 delta Scenario、test-plan 與斷言片段表檢查越界與遺漏，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 每個 Scenario 與 test-plan 列都有對應改動或驗收，新 it 名稱與 delta「驗收」逐字相同
  - [ ] RED 對應正確的 Scenario；紅燈紀錄真實（失敗原因是內容差異，不是語法或型別錯誤）
  - [ ] 定稿與 design「中英對照表」逐字相同；沒有改到其他 key、其他題目或 E2E
  - [ ] GREEN 只滿足 RED，沒有碰無關 Requirement
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：需判斷斷言片段的強度（能否擋住舊說法回來）、中英語意是否一致且符合規則書、快照差異是否只限勘誤，最強模型最能抓到遺漏。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] 新 it 的正向片段只在新文字出現、負向片段只在舊文字出現；沒有與既有 it 重複的斷言
  - [ ] 中英定稿語意一致，與 design「查證依據」引用的條文一致；英文用語符合術語表
  - [ ] 改動符合所在檔案既有格式（`questions.rules.test.ts` 兩格空白、單引號、無分號；`guide-rules.test.ts` tab、雙引號、分號）
- **SHALL NOT**：重新爭論規格或 design 已定的取捨（例如 MODIFIED 壓縮措辭、不寫「外緣」）。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **when**：§2 勾完、3.1～3.4 指令驗收完成後一次。
- **review checklist**：
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact＋本 change 的 openspec 目錄；主 spec、schemas、`docs/`、runbook、lockfile、`playwright.config.ts`、`tests/e2e/**` 無改動
  - [ ] 三處定稿與相鄰內容（`scoring.p1`、`scoring.callout*`、`court.p3`、`serve.p3`、題庫 `score-01`／`score-04`／`serve-05`）沒有新矛盾
  - [ ] 單元測試檔數／測試數與 environment.md「完成後預期值」相同；`--list` 1027
  - [ ] delta spec 與實作一致；兩條 delta Requirement 本文 ≤ 500 字；tasks 對真紅燈與 regression guard 的標註與紀錄一致
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現行號、原文或主 spec 與 design 不符 → 停止回報 coordinator，不得自行改寫定稿或 delta
  - 2.1 沒有紅燈（或紅燈數、原因與預期不同）→ 停止回報，不得改斷言遷就
  - 快照機械比對不相符、或需要動到範圍外檔案與 E2E → 停止回報（範圍變更）
  - 任何角色對定稿的規則正確性有疑慮 → 停止回報 coordinator（design Open Questions 1），不得自行改措辭

## Model selection principle

用能勝任該角色的最弱模型；Implementer 與 Spec Reviewer 用 `sonnet`，Code-Quality 與 Final 用 `opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
