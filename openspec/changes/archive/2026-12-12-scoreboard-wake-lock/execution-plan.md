<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: scoreboard-wake-lock

## Mode

`subagent-driven`

三組實作**依序**派工（B 組 mock 的模組由 A 組建立；C 組的 E2E 驗的是 B 組接好的行為），每組一個全新 Implementer：

| 組 | tasks | 內容 | 範圍（只可新增或修改這些檔） |
|---|---|---|---|
| A | §2 | 螢幕常亮模組（一個真紅燈＋GREEN＋REFACTOR） | 新增 `nextjs-pickball/lib/scoreboard/screen-wake-lock.ts`、`nextjs-pickball/lib/scoreboard/screen-wake-lock.test.ts` |
| B | §3 | 計分板接線（一個真紅燈＋GREEN＋REFACTOR） | 新增 `nextjs-pickball/components/scoreboard/Scoreboard.wake-lock.test.tsx`；修改 `nextjs-pickball/components/scoreboard/Scoreboard.tsx` |
| C | §4、§5 | E2E spec 撰寫（不執行）與文件 | 新增 `nextjs-pickball/tests/e2e/specs/scoreboard-wake-lock.spec.ts`；修改 `nextjs-pickball/CLAUDE.md`（只動「目錄約定」`lib/` 那一列的 `scoreboard/` 模組列表） |

每組完成後跑 Stage 1 → Stage 2；三組都過後由 Final Code Review 一次看完整個 diff。
§1（對齊與查證）、§6.1～6.5 由 leader 自己執行；6.6（E2E gate）、6.7（preview）、6.8（verify）、6.9（合併封存）由 coordinator 執行；6.10 由使用者真機手動驗收、不擋合併。
**不用 git worktree**：在主 repo 的 `change/scoreboard-wake-lock` 分支上進行（environment.md）。
**本 change 有兩個真紅燈**（design D7）：2.1、3.1 必須在 shell 實際看到紅燈並記下失敗內容；E2E 與文件照實標註。**不得偽造紅燈**。
**實作期間不執行 E2E**：任何角色都不跑 `playwright test`（`--list` 除外）。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 分層、實作期間不執行 E2E、重負載規則、標註、範圍、授權改動的既有測試＝無）。
2. **test-plan.md** 檔頭（含「測試替身約定」）與該組對應段落全文：
   - A → 「計分板螢幕常亮的申請與重新申請」全表、「…不支援或被拒時靜默降級」與「…與錄影螢幕常亮各自持有」兩表中 `screen-wake-lock.test.ts` 的列
   - B → 「計分進行中保持螢幕常亮」表中 `Scoreboard.wake-lock.test.tsx` 的四列
   - C → 三個 `e2e` 列、「指令驗收」表的「E2E 載入」「E2E 不含寫死中文」兩列
3. **相關 spec 片段**（`openspec/changes/scoreboard-wake-lock/specs/scoreboard/spec.md`）：
   - A → 「計分板螢幕常亮的申請與重新申請」「計分板螢幕常亮不支援或被拒時靜默降級」「計分板螢幕常亮與錄影螢幕常亮各自持有」三條全文
   - B → 「計分進行中保持螢幕常亮」全文
   - C → 「計分進行中保持螢幕常亮」與「計分板螢幕常亮不支援或被拒時靜默降級」的三個 E2E Scenario
4. **相關 design 片段**：
   - 共同：Context 表、Goals、Non-Goals、Decision D7、「既有測試檔變動清單」、Risks 全文。
   - A：Decision D1、D2、D3。
   - B：Decision D1、D4。
   - C：Decision D6；文件改動照 tasks 5.1 的字句。
5. **既有介面**（指定以 Read 讀完的絕對路徑）：
   - A：`C:/Users/user/Desktop/project/hono-nextjs-pickball/nextjs-pickball/hooks/useRecordingSession.ts`（第 84～134 行，參考寫法，**不可修改**）、同目錄 `useRecordingSession.test.tsx`（第 100～150、257～330 行，測試替身寫法）、`C:/Users/user/Desktop/project/hono-nextjs-pickball/nextjs-pickball/lib/matchmaker/slot-round-recheck.ts`（第 1～45 行，`lib/` 訂閱並回傳取消函式的既有型態）與其測試 `slot-round-recheck.test.ts`。
   - B：`C:/Users/user/Desktop/project/hono-nextjs-pickball/nextjs-pickball/components/scoreboard/Scoreboard.tsx`（全檔）、同目錄 `Scoreboard.test.tsx`（全檔，mock 寫法）、`Scoreboard.en.test.tsx`（第 1～60 行）、§2 完成後的 `lib/scoreboard/screen-wake-lock.ts`、`C:/Users/user/Desktop/project/hono-nextjs-pickball/nextjs-pickball/lib/sync/sync-status.ts`（`isContentBlocked`）、`C:/Users/user/Desktop/project/hono-nextjs-pickball/nextjs-pickball/hooks/useScoreboardStore.ts`（第 1～40 行，`ScoreboardBindingStatus`）。
   - C：`C:/Users/user/Desktop/project/hono-nextjs-pickball/nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`（第 1～60、560～580 行）、`tests/e2e/specs/match-stage.spec.ts`（第 15～40 行，`KNOWN_DEV_ONLY_NOISE` 與 `pageerror`）、`tests/e2e/i18n/matchmaker-play.spec.ts`（第 1～35 行，`createTranslator`）、`C:/Users/user/Desktop/project/hono-nextjs-pickball/nextjs-pickball/messages/zh-TW.json`（`scoreboard` namespace，第 33～75 行）、`C:/Users/user/Desktop/project/hono-nextjs-pickball/nextjs-pickball/CLAUDE.md`（「目錄約定」`lib/` 那一列）。
6. **「不給你」清單**：其他組的 tasks 與 design 片段、其他 capability spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change、`docs/**`、`session-ops-runbook-p1-p7.md`。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `C:/Users/user/Desktop/project/hono-nextjs-pickball`，分支 `change/scoreboard-wake-lock`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **本機為 Windows（Git Bash 與 PowerShell）**。subagent 的 shell cwd 每次呼叫都會重設，**每一個指令都以 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && …` 開頭**，在同一個呼叫內執行；**不得在 repo 外的 cwd 執行 pnpm**（corepack 會換成 pnpm 12.9.1 並以 `ERR_PNPM_BAD_PM_VERSION` 失敗）。單檔測試：`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball test --run <相對 nextjs-pickball 的路徑>`——**`--run` 前不可加 `--`**，否則 vitest 收不到路徑會跑完整套。
b. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；只允許 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball exec playwright test --list`（基線 `Total: 1144 tests in 53 files`，C 組完成後須為 `1159 tests in 54 files`）。以 E2E 驗收的項目一律標「E2E 驗收（合併前 gate）」。
c. **真紅燈要真的**：2.1、3.1 寫完測試後**先執行、在 shell 看到失敗**再 commit，紀錄寫下失敗訊息摘要與 failed／passed 數（預期見 tasks）。2.1 的失敗原因必須是「`./screen-wake-lock` 模組解析失敗」；3.1 必須是「`holdScreenWakeLock` 未被呼叫」類的斷言失敗，不是語法、型別或 mock 設定錯誤。**不得以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**；早已成立的行為只能照實標 regression guard。
d. **TDD 三步、逐 task 一個 commit**：RED 用 `test:`、GREEN 用 `feat:`、REFACTOR 用 `refactor:`（無壞味道則註記 skipped、不 commit）、文件用 `docs:`；`test:` 與 `feat:` 不得合併成一個 commit。commit 訊息用 Conventional Commits、繁體中文；**不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。註解只寫「為什麼」，繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。
e. **範圍**：改動 MUST 落在該組「範圍」欄的檔案內，逐字遵守 design 定稿（D1～D7）與 delta spec。it／test 名稱 MUST 與 delta spec「驗收」逐字一致，不得自行增刪 it。**既有測試檔一個都不改**（design「既有測試檔變動清單」＝無）；若既有測試因本組改動轉紅，停下回報 `BLOCKED`，不得改測試遷就。
f. **不碰錄影**：`nextjs-pickball/hooks/useRecordingSession.ts`、`hooks/useRecordingSession.test.tsx`、`hooks/useRecordingSession.en.test.tsx` 與 `hooks/` 目錄下任何檔案 SHALL NOT 修改或新增；錄影的 `wakeLockUnavailable` 提示一字不變。
g. **不新增使用者可見文案、不新增相依**：SHALL NOT 改 `messages/*.json`、`i18n/**`（含 `client-namespaces.ts`、寫死漢字允許清單）、`package.json`、`pnpm-lock.yaml`。E2E 的文案一律由 `messages/zh-TW.json` 取得（帶參數者以 `createTranslator` 渲染），**不寫死任何中文字面量**（`test(...)`／`test.describe(...)` 名稱與註解除外）。
h. 型別以 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm -r exec tsc --noEmit` 的 exit code 為準，編輯器診斷不可信。2.1 的 RED commit 會有 TS2307（測試匯入尚不存在的模組），2.2 必須在**同一次派工內**緊接完成讓 tsc 回到 exit 0；其餘每個 commit 都必須 tsc exit 0。改動的前端檔 ESLint：`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball exec eslint <檔案…>`，0 errors（編輯時 hook 也會逐檔 lint，被擋時先讀 lint 輸出）。
i. **重負載指令（全套單元測試、全套 lint、build、dev server）一次只跑一個、前景執行**，不得背景並行；單檔或單目錄 vitest 不算重負載。清殘留 process 只 kill 路徑含 `hono-nextjs-pickball` 的 PID（以 `netstat -ano | findstr ":3005 :8787"` 與 PowerShell `Get-Process -Id <pid> | Select-Object Path` 確認），禁止依名稱整批 kill。
j. **git**：repo 已設定 `core.autocrlf=false`、檔案一律 LF，**不得改 git 設定、不得把檔案存成 CRLF**。禁止 `git worktree add`、切換分支、`git merge`、`git push`、`git commit --amend`、`--no-verify`。
k. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）。
l. SHALL NOT 改動 `openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`session-ops-runbook-p1-p7.md`、`playwright.config.ts`、範圍外的任何檔案；SHALL NOT 執行 `openspec archive`。需要時回報 `BLOCKED` 或 `NEEDS_CONTEXT`。
m. **每次呼叫 Agent tool MUST 帶 `model` 與 `effort: "high"`**（使用者 2026-12-10 指示）；Implementer、Spec Reviewer 用 `sonnet`，Code-Quality、Final 用 `opus`；**不得使用 `fable`、`haiku`**。
n. 派出 subagent 之後 leader 不可結束回合；脈絡將盡就在派下一個角色**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。**不得停在 2.1 與 2.2 之間**（主 repo 的 Stop hook 會因 TS2307 擋下）。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model` 與 `effort: "high"`。

### Implementer

- **default_model**: `sonnet`（`effort: high`）
- **rationale**：行為、檔案位置、it 名稱與預期紅燈都已在 design／test-plan 定稿，sonnet 足以照稿實作；使用者規定實作不得用 haiku、不得用 fable。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - 2.1、3.1 的紅燈數或失敗原因與 tasks 預期不同
  - GREEN 後出現 design 未列的 tsc 錯誤或既有測試轉紅
  - 3.1 的 mock 在 happy-dom 下無法穩定觀察 effect 的呼叫與清除（需要判斷是否為測試寫法問題）
- **self-review checklist**（結果記入該組最後一個 task 的紀錄）：
  - [ ] `git diff main --stat` 的檔案 ⊆ 該組範圍（外加前組已合法改動的檔案）
  - [ ] A：2.1 有 shell 紅燈紀錄（模組解析失敗）；2.2 後 7 個 it 全綠、tsc exit 0
  - [ ] B：3.1 有 shell 紅燈紀錄（4 failed）；3.2 後 4 個 it 全綠、`components/scoreboard/` 整目錄全綠、`hooks/useRecordingSession` 兩檔全綠
  - [ ] C：`--list` 為 1159／54；新 spec 除 `test(...)`／`test.describe(...)` 名稱與註解外，字串字面量不含中文；`git diff main -- nextjs-pickball/CLAUDE.md` 只動 `lib/scoreboard/` 模組列表一處
  - [ ] tsc exit 0；改動的前端檔 ESLint 0 errors；`git diff main --stat -- nextjs-pickball/hooks nextjs-pickball/messages nextjs-pickball/i18n` 無輸出

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`（`effort: high`）
- **rationale**：對照 delta Scenario、test-plan 與範圍檢查越界與遺漏，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 該組每個 Scenario 與 test-plan 列都有對應測試，it／test 名稱與 delta「驗收」逐字相同，斷言內容符合 Scenario 的 WHEN／THEN
  - [ ] RED 對應正確的 Scenario；紅燈紀錄真實（2.1 為模組解析失敗、3.1 為呼叫斷言失敗），沒有 mutation 偽造
  - [ ] 沒有做 spec 沒要求的事（例如顯示提示、改錄影、在 `setup`／`finished` 申請、加相依、改翻譯檔、改既有測試）
  - [ ] GREEN 只滿足 RED；B 組的條件與 design D4 逐字一致、effect 排在所有早退之前
  - [ ] C 組：E2E 未被執行（只有 `--list`）；文案全取自翻譯檔
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`（`effort: high`）
- **rationale**：Wake Lock 的非同步時序（晚到的 sentinel、瀏覽器自行釋放、重複申請防護、rejection 吞掉的位置）與 effect 清除時機最容易藏邊界錯誤，最強模型最能抓到。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] A：同一時間最多一個申請在途；停止後不再申請且晚到的 sentinel 會釋放；`release` 事件 listener 在停止時移除；`request`／`release()` 的 rejection 都被接住、沒有 floating promise；模組層級不觸碰 `navigator`／`document`；檔頭註解說明與錄影端實作的關係（design D2）
  - [ ] A：測試替身在 `afterEach` 完整還原（`vi.unstubAllGlobals()`、刪除 `visibilityState` 覆寫）；未處理 rejection 的偵測確實有效（handler 在 macrotask 之後才斷言）
  - [ ] B：effect 依賴只有 `keepScreenAwake`；早退前呼叫、不改 hook 順序；不影響既有渲染路徑
  - [ ] C：`expect.poll` 取代固定等待；探針以 `configurable: true` 定義、不污染其他 spec；Strict Mode 下斷言仍穩定（以 `active` 判定）
  - [ ] 改動符合所在檔案既有格式（tab 縮排、雙引號、分號；`import type` 用於純型別）
- **SHALL NOT**：重新爭論 design 已定的取捨（例如不放 `hooks/`、不抽共用、靜默降級、D4 條件）。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`（`effort: high`）
- **when**：§2～§5 勾完、6.1～6.4 指令驗收完成後一次。
- **review checklist**：
  - [ ] `git diff main...HEAD --stat` ⊆ proposal Impact＋本 change 的 openspec 目錄；主 spec、schemas、`docs/`、runbook、lockfile、`playwright.config.ts`、`messages/*.json`、`i18n/**`、`hooks/**`、既有測試檔無改動
  - [ ] 三組命名一致（`holdScreenWakeLock`、`keepScreenAwake`、探針欄位）；`Scoreboard.tsx` 註解、`screen-wake-lock.ts` 檔頭與 `nextjs-pickball/CLAUDE.md` 的描述彼此一致
  - [ ] 單元測試檔數／測試數與 environment.md「完成後預期值」相同；`--list` 1159／54
  - [ ] delta spec 與實作一致；四條 delta Requirement 本文 ≤ 500 字；tasks 對真紅燈、E2E 驗收、不適用 TDD 的標註與紀錄一致
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus`（仍帶 `effort: high`）重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現行號、檔案結構或 `hooksInventory.test.ts` 讀取來源與 design Context 不符 → 停止回報 coordinator，不得自行改寫 design 或 delta
  - 2.1、3.1 沒有紅燈（或紅燈數、原因與預期不同）→ 停止回報，不得改斷言遷就
  - 既有測試（特別是 `Scoreboard*.test.tsx`、`useRecordingSession*.test.tsx`、`hooksInventory.test.ts`）因改動轉紅 → 停止回報（範圍變更）
  - 需要動到範圍外檔案、翻譯檔、`hooks/` 或錄影實作 → 停止回報（範圍變更）

## Model selection principle

用能勝任該角色的最弱模型；Implementer 與 Spec Reviewer 用 `sonnet`，Code-Quality 與 Final 用 `opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model` 與 `effort: "high"`。
