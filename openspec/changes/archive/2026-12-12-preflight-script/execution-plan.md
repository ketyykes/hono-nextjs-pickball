<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: preflight-script

## Mode

`subagent-driven`

五組實作**依序**派工（群組之間序列，不並行），每組一個全新 Implementer：

| 組 | tasks | 內容 | 範圍（只可新增或修改這些檔） |
|---|---|---|---|
| A | §2 | 參數解析與步驟清單（一個真紅燈＋GREEN＋REFACTOR） | 新增 `scripts/preflight-lib.mjs`、`scripts/preflight-steps.test.mjs` |
| B | §3 | 執行編排與摘要（一個真紅燈＋GREEN＋REFACTOR） | 新增 `scripts/preflight-run.test.mjs`；修改 `scripts/preflight-lib.mjs` |
| C | §4 | preview 網址與回應判定（一個真紅燈＋GREEN＋REFACTOR） | 新增 `scripts/preflight-preview.test.mjs`；修改 `scripts/preflight-lib.mjs` |
| D | §5 | 進入點、子程序模組與 root script（不適用 TDD） | 新增 `scripts/preflight.mjs`、`scripts/preflight-process.mjs`；修改 root `package.json`（只動 `scripts` 的兩行） |
| E | §6 | 文件（不適用 TDD） | 修改 `README.md`、root `CLAUDE.md`（只動 design D12 指定的位置） |

依序的理由：B、C 擴充 A 建立的模組；D 匯入 A～C 的純函式；E 描述 D 的實際行為。

每組完成後跑 Stage 1 → Stage 2；五組都過、7.1～7.3 完成後，由 Final Code Review 一次看完整個 diff。

分工：
- leader 自己執行：§1（對齊與查證）、7.1～7.3。
- coordinator 執行：7.4（`pnpm preflight --full`，兼合併前 gate）、7.5（verify）、7.6（合併封存）。

其他約束：
- **不用 git worktree**：在主 repo 的 `change/preflight-script` 分支進行（environment.md）。
- **本 change 有三個真紅燈**（design D11）：2.1、3.1、4.1 必須在 shell 實際看到紅燈並記下失敗內容。D、E 組標「不適用 TDD」。**不得偽造紅燈。**
- **實作期間不執行 E2E、不執行 preview**：任何角色都不跑 `playwright test`、`pnpm test:e2e`、`pnpm preview`、`pnpm preflight --full`。`pnpm preflight`（預設模式）只由 leader 在 7.1 跑一次。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 分層、實作期間不執行 E2E 與 preview、重負載規則、標註、範圍、授權改動的既有檔案）。
2. **test-plan.md** 檔頭（含「測試替身約定」「執行方式」）與該組對應段落全文：
   - A → 「pnpm preflight 依部署前檢查清單的順序執行檢查」表中 7 個 `unit` 列
   - B → 「pnpm preflight 第一個失敗即停止並印出摘要」表中 6 個 `unit` 列
   - C → 「pnpm preflight 的 preview 步驟確認兩語系首頁屬於本專案」表中 6 個 `unit` 列
   - D → 「--help 的實際行為」「未知參數的實際行為」「實際子程序的非 0 結束碼」三列，「root 工具腳本的純邏輯以 node:test 測試且不新增相依」全表，以及「pnpm preflight 的 preview 步驟確認兩語系首頁屬於本專案」的指令驗收列（了解 7.4 會如何驗收，D 組不執行）
   - E → 「部署前手動檢查清單保留並記載與 pnpm preflight 的對應」全表
3. **相關 spec 片段**（`openspec/changes/preflight-script/specs/dev-workflow/spec.md`）：
   - A → 「pnpm preflight 依部署前檢查清單的順序執行檢查」全文
   - B → 「pnpm preflight 第一個失敗即停止並印出摘要」全文
   - C → 「pnpm preflight 的 preview 步驟確認兩語系首頁屬於本專案」全文
   - D → 以上三條，加「root 工具腳本的純邏輯以 node:test 測試且不新增相依」全文
   - E → 「部署前手動檢查清單保留並記載與 pnpm preflight 的對應」全文
4. **相關 design 片段**：
   - 共同：Context 表、Goals、Non-Goals、Decision D1、D4、D11、「既有檔案變動清單」、Risks 全文。
   - A：Decision D2、D3、D9。
   - B：Decision D4 的 `runSteps` 規則與摘要格式（已含於共同）。
   - C：Decision D8 的 `checkPreviewResponse` 規則與 `escapeHtml` 規則。
   - D：Decision D2、D5、D6、D7、D8、D10。
   - E：Decision D12（兩段文件定稿逐字貼上）。
5. **既有介面**（指定以 Read 讀完的絕對路徑）：
   - A：`C:/Users/user/Desktop/project/hono-nextjs-pickball/README.md`（第 58～80 行，清單原文，**不可修改**）、`C:/Users/user/Desktop/project/hono-nextjs-pickball/package.json`（全檔，了解 root 沒有 `"type"`）。
   - B：§2 完成後的 `scripts/preflight-lib.mjs` 與 `scripts/preflight-steps.test.mjs`（風格與匯出方式）。
   - C：§3 完成後的 `scripts/preflight-lib.mjs`；`C:/Users/user/Desktop/project/hono-nextjs-pickball/nextjs-pickball/messages/zh-TW.json` 與 `en.json` 的 `site` namespace（只讀，取標題原文作為測試資料）。
   - D：§4 完成後的 `scripts/preflight-lib.mjs` 與三個測試檔；`C:/Users/user/Desktop/project/hono-nextjs-pickball/package.json`；`C:/Users/user/Desktop/project/hono-nextjs-pickball/nextjs-pickball/package.json`（`preview` script）；`C:/Users/user/Desktop/project/hono-nextjs-pickball/nextjs-pickball/playwright.config.ts`（第 60～76 行，`reuseExistingServer`）。
   - E：`C:/Users/user/Desktop/project/hono-nextjs-pickball/README.md`（第 56～80 行）、`C:/Users/user/Desktop/project/hono-nextjs-pickball/CLAUDE.md`（「常用指令」表）；§5 完成後的 `scripts/preflight.mjs`（確認文件描述與實作一致）。
6. **「不給你」清單**：其他組的 tasks 與 design 片段、其他 capability spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change、`docs/**`、`session-ops-runbook-p1-p7.md`。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `C:/Users/user/Desktop/project/hono-nextjs-pickball`，分支 `change/preflight-script`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **本機為 Windows（Git Bash 與 PowerShell）**。
   - subagent 的 shell cwd 每次呼叫都會重設，**每一個指令都以 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && …` 開頭**，在同一個呼叫內執行。
   - **不得在 repo 外的 cwd 執行 pnpm**：corepack 會換成 pnpm 12.9.1，並以 `ERR_PNPM_BAD_PM_VERSION` 失敗。
   - 工具腳本單檔測試：`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && node --test scripts/<測試檔名>`；§5 之後可用 `pnpm test:scripts`（三檔全跑）。

b. **實作期間不執行 E2E、不執行 preview**：任何角色都不跑 `playwright test`、`pnpm test:e2e`、`pnpm --filter ./nextjs-pickball preview`、`pnpm preflight --full`。`pnpm preflight`（預設模式）也**不得**由 subagent 執行（它會跑完前端、後端全套），只由 leader 在 7.1 執行。D 組驗證進入點只用 `--help`、`--bogus` 與 `runCommand("exit 3")`。

c. **真紅燈要真的**：2.1、3.1、4.1 寫完測試後**先執行、在 shell 看到失敗**再 commit，紀錄寫下失敗訊息摘要與 `# tests`／`# pass`／`# fail` 數。
   - 2.1 的失敗原因必須是「`./preflight-lib.mjs` 找不到」（`ERR_MODULE_NOT_FOUND`）。
   - 3.1、4.1 必須是「`preflight-lib.mjs` 沒有提供該具名匯出」（`SyntaxError: … does not provide an export named …`），不是測試本身的語法錯誤或打錯字。
   - 前一組的測試檔必須照常全過（以 `node --test scripts/<前一組測試檔>` 確認）。
   - **不得以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**；早已成立的行為只能照實標 regression guard。

d. **TDD 三步、逐 task 一個 commit**：
   - RED 用 `test:`、GREEN 用 `feat:`、REFACTOR 用 `refactor:`（無壞味道則註記 skipped、不 commit）；D 組的模組用 `feat:`、root script 用 `chore:`；E 組用 `docs:`。`test:` 與 `feat:` 不得合併成一個 commit。
   - Conventional Commits，繁體中文。
   - **不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。
   - 註解只寫「為什麼」，繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。

e. **範圍**：
   - 改動 MUST 落在該組「範圍」欄的檔案內，逐字遵守 design 定稿（D1～D12）與 delta spec。
   - it 名稱 MUST 與 test-plan 的 Test name 欄逐字一致，不得自行增刪 it。
   - 步驟的 `command` 字串 MUST 與 README 第 63～69 行逐字相同；**README 一個字都不得為了讓測試通過而修改**（E 組只新增 design D12 的一行）。
   - **既有測試檔一個都不改**（三個 workspace 的測試與測試設定都不在範圍內）。若任何既有測試因本組改動轉紅，停下回報 `BLOCKED`。

f. **純邏輯的邊界**：`scripts/preflight-lib.mjs` SHALL NOT 匯入 `node:child_process`、`node:fs`，SHALL NOT 呼叫 `fetch`，SHALL NOT 使用 `process.on`／`once`／`exit`／`kill`／`stdout`／`stderr`。讀 README 只在測試檔內進行。

g. **process 收尾（D 組）**：只能以自己 `spawn` 得到的 PID 結束 process tree（Windows `taskkill /PID <pid> /T /F`，其他平台 `process.kill(-pid, …)`）。SHALL NOT 以名稱（`taskkill /IM`、`pkill`、`killall`）或埠號尋找並結束任何 process。SHALL NOT 設定 `CI` 環境變數。

h. **不新增相依、不改其他設定**：SHALL NOT 改 `pnpm-lock.yaml`、`pnpm-workspace.yaml`、任何 workspace 的 `package.json`、`tsconfig.json`、`vitest.config.ts`、`playwright.config.ts`、`wrangler.jsonc`、`eslint.config.mjs`、`.claude/**`、`AGENTS.md`。root `package.json` 只允許 D 組在 `scripts` 新增 `preflight` 與 `test:scripts` 兩行（逐字依 design「既有檔案變動清單」）。SHALL NOT 新增 root `tsconfig.json`、ESLint 設定，SHALL NOT 加 `// @ts-check`（design D10）。

i. **重負載指令一次只跑一個、前景執行**，不得背景並行。重負載指全套單元測試、全套 lint、tsc、build、dev server、preview、E2E、`pnpm preflight`；`node --test scripts/…` 與 `pnpm test:scripts` 不算。subagent **不跑**任何重負載（本 change 的 A～E 組都不需要）。

j. **git**：
   - repo 已設定 `core.autocrlf=false`、`core.eol=lf`，檔案一律 LF、UTF-8 無 BOM。**不得改任何 git 設定**，不得把檔案存成 CRLF。以 PowerShell 寫檔時注意不要產生 CRLF 或 BOM。
   - 禁止 `git worktree add`、切換分支、`git merge`、`git push`、`git commit --amend`、`--no-verify`、`git reset --hard`。

k. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）。

l. SHALL NOT 改動 `openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`session-ops-runbook-p1-p7.md`、範圍外的任何檔案；SHALL NOT 執行 `openspec archive`。需要時回報 `BLOCKED` 或 `NEEDS_CONTEXT`。

m. **每次呼叫 Agent tool MUST 帶 `model` 與 `effort: "high"`**（使用者 2026-12-10 指示）。Implementer、Spec Reviewer 用 `sonnet`，Code-Quality、Final 用 `opus`；**不得使用 `fable`、`haiku`**。

n. 派出 subagent 之後，leader 不可結束回合。脈絡將盡時，就在派下一個角色**之前**乾淨停止，把狀態寫進 design.md `## Open Questions` 並 commit 後回報。

o. 編輯 root `scripts/` 時，ESLint hook 不會觸發（或只輸出 "File ignored"），Stop hook 的 tsc 也不涵蓋 `scripts/`，兩者都屬正常（design Context 第 13 列）。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model` 與 `effort: "high"`。

### Implementer

- **default_model**: `sonnet`（`effort: high`）
- **rationale**：純函式的 API、步驟字串、摘要格式與 process 收尾方式都已在 design 定稿，sonnet 足以照稿實作；使用者規定實作不得用 haiku、不得用 fable。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）。
  - A 組：README 一致性測試在不改 README 的前提下無法通過（例如解析規則與 README 實際格式不符）。
  - D 組：`runCommand("exit 3")` 在 Windows 上拿不到 3，或 `--help` 沒有被 pnpm 傳給腳本。
- **self-review checklist**（結果記入該組最後一個 task 的紀錄）：
  - [ ] `git diff main --stat` 的檔案 ⊆ 該組範圍（外加前組已合法改動的檔案與 openspec 目錄）
  - [ ] RED 組：紅燈紀錄含失敗訊息原文摘要與 `# tests`／`# pass`／`# fail`；GREEN 後該檔 `# fail 0`，前組測試檔仍 `# fail 0`
  - [ ] it 名稱與 test-plan 逐字一致；`command` 字串與 README 逐字一致
  - [ ] `git grep -n -E "node:child_process|node:fs|fetch\(|process\.(on|once|exit|kill|stdout|stderr)" -- scripts/preflight-lib.mjs` 無輸出
  - [ ] D 組：`pnpm test:scripts` `# fail 0`；`--help` 結束碼 0、`--bogus` 結束碼 2 且都沒有開始任何步驟；`runCommand("exit 3")` 回 `exitCode: 3`；`git diff main -- package.json` 只有兩行 `+`
  - [ ] E 組：`git diff main -- README.md CLAUDE.md` 各只有 2 行 `+`、沒有 `-`；`pnpm test:scripts` 仍 `# fail 0`
  - [ ] 新檔皆為 LF、UTF-8 無 BOM（`git ls-files --eol -- scripts` 為 `i/lf w/lf`）

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`（`effort: high`）
- **rationale**：對照 delta Scenario、test-plan 與範圍檢查越界與遺漏，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上就回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 該組每個 Scenario 與 test-plan 列都有對應的 it 或指令紀錄，名稱逐字一致
  - [ ] 紅燈誠實：失敗原因符合 tasks 的預期（模組或匯出不存在），沒有 mutation 偽造
  - [ ] 沒有做 spec 沒要求的事：沒有 `--from`／`--only`／`--skip`／`--port` 等選項、沒有改 README 既有行、沒有新增相依或設定檔、沒有清 `.next`、沒有偵測或結束 dev server、沒有設 `CI`
  - [ ] A：預設 5 步、`--full` 7 步，指令字串與 README 逐字相同；未知參數為錯誤而非警告
  - [ ] B：fail-fast、拋錯記為失敗、中斷 130、摘要含 design D4 的狀態字與結果行
  - [ ] C：`redirect: "manual"` 的語意（3xx 即失敗）反映在判定規則；標題以跳脫後比對
  - [ ] D：preview 只以自己的 PID 收尾；就緒網址只取自輸出；結束碼 0／1／2／130 對應正確
  - [ ] E：兩段文字與 design D12 逐字相同
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`（`effort: high`）
- **rationale**：跨平台 spawn、訊號處理、process tree 收尾與串流解析容易藏邊界錯誤（chunk 切斷、重複收尾、未處理的 promise rejection），用最強模型。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] 純函式無副作用、輸入不被修改；JSDoc 與實作一致；ESM 匯出風格一致
  - [ ] 測試不依賴計時器、執行順序或真實檔案以外的環境（README 只讀不寫）
  - [ ] D：`spawn` 的 `error` 與 `exit` 都有處理；同一個 child 不會被收尾兩次或漏收；收尾放在 `finally`；`SIGINT` 處理器在結束時解除或不影響結束碼；`taskkill` 由 Node 直接執行（不經 shell）；POSIX 的 `detached` 只用於 preview
  - [ ] D：`Ready on` 被切在兩個 chunk 之間時仍能偵測；輸出轉印不改動內容
  - [ ] D：`fetch` 有逾時；收尾後的確認輪詢有上限；所有錯誤訊息為繁體中文且含可行動的資訊（網址、PID、結束碼）
  - [ ] 註解為繁體中文、只寫原因；縮排與引號與 repo 既有 `.mjs`（`nextjs-pickball/eslint.config.mjs`、`postcss.config.mjs`）一致
- **SHALL NOT**：重新爭論 design 已定的取捨（`shell: true`、不納入 lint／tsc、不串進 `pnpm test`、15 分鐘就緒上限、標題比對方式）。風格分歧時，既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`（`effort: high`）
- **when**：§2～§6 勾完、7.1～7.3 完成後一次。
- **review checklist**：
  - [ ] `git diff main...HEAD --stat` ⊆ proposal Impact 的 6 個新檔與 3 個修改檔，加本 change 的 openspec 目錄；主 spec、schemas、`docs/`、runbook、lockfile、workspace 設定、`.claude/`、`AGENTS.md`、產品程式碼都沒有改動
  - [ ] 五組彼此一致：`buildSteps` 的字串＝README＝`CLAUDE.md`／README 新增行的描述；摘要格式＝design D4；`preflight.mjs` 使用的是 lib 的函式而非另寫一份
  - [ ] 7.1 的實跑紀錄：五步皆通過、各步耗時與總耗時、結束碼 0，各 workspace 的測試數與 P0 合併後基線相同
  - [ ] delta spec 與實作一致；五條 ADDED 本文 ≤ 500 字；tasks 的「真紅燈」「不適用 TDD」標註與紀錄一致
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus`（仍帶 `effort: high`）重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**（以下情況都停止並回報 coordinator）：
  - 1.1 發現 P0 `windows-test-compat` 尚未合併封存 → 不得開始 §2。
  - 1.2 發現 README 第 58～80 行、root `package.json` 的 `scripts` 或 root `CLAUDE.md` 常用指令表與 design Context 不符 → 不得自行改寫 design 或 delta。
  - 需要修改 README 既有行、或任何 workspace 檔案才能讓測試或實作成立 → 範圍變更。
  - 7.1 預設模式實跑有任一步失敗 → 先判斷是本 change 造成、負載，還是環境（對照 P0 合併後的基線）；不得改測試或加大逾時遷就。
  - 7.4 `--full` 後仍有 preview 程序或埠仍在 LISTENING → 依 PID 手動清除並回報，不得以名稱清除。

## Model selection principle

用能勝任該角色的最弱模型：Implementer 與 Spec Reviewer 用 `sonnet`，Code-Quality 與 Final 用 `opus`。**任何情況不得使用 `fable`，也不使用 `haiku`。** 每次 Agent 呼叫明確帶 `model` 與 `effort: "high"`。
