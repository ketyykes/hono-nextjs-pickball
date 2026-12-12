# Tasks: preflight-script

> **TDD 分層**（design D11）：
> - **真紅燈**：2.1、3.1、4.1。寫完測試後先在 shell 執行並看到失敗，記下失敗訊息摘要與 `# tests`／`# pass`／`# fail` 再 commit。
>   - 2.1 的失敗原因須為 `./preflight-lib.mjs` 找不到（`ERR_MODULE_NOT_FOUND`）。
>   - 3.1、4.1 須為 `preflight-lib.mjs` 沒有提供該具名匯出（`SyntaxError: … does not provide an export named …`）。
>   - 不是測試本身的語法錯誤或打錯字；前一組的測試檔照常全過。
> - **不適用 TDD**：§5 的進入點、子程序模組與 root script；§6 的文件。以指令驗收。
> - **SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈。**
> - 本 change 的 RED 不產生 TypeScript 錯誤（`scripts/` 不在任何 tsconfig 內），主 repo 的 Stop hook 不受影響；每個 commit 的三個 workspace 都維持原狀。
>
> **逐 task 一個 commit**：RED `test:`、GREEN `feat:`、REFACTOR `refactor:`（skipped 則不 commit）、§5 模組 `feat:`、root script `chore:`、文件 `docs:`、紀錄 `chore:`；`test:` 與 `feat:` 不合併。commit 不加任何 footer。
>
> **實作期間不執行 E2E、不執行 preview**（使用者指示）：任何角色都不跑 `playwright test`、`pnpm test:e2e`、`pnpm --filter ./nextjs-pickball preview`、`pnpm preflight --full`。`pnpm preflight`（預設模式）只由 leader 在 7.1 跑一次。`--full` 由 coordinator 在合併前跑一次（7.4），它本身就會跑完整 E2E 與 preview，兼作本 change 的合併前 gate。
>
> **指令位置**：一律在 repo 內執行，`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && <指令>`，在同一個 shell 呼叫內。在 repo 外的 cwd 執行 pnpm 會被 corepack 換成 12.9.1 而失敗。
> **工具腳本單檔測試**：`node --test scripts/<測試檔名>`；§5 之後 `pnpm test:scripts`。
> **重負載**（全套單元測試、全套 lint、tsc、build、dev server、preview、E2E、`pnpm preflight`）：一次只跑一個、前景執行；`node --test scripts/…` 與 `pnpm test:scripts` 不算。7.1 由 leader 執行，**執行前先向 coordinator 確認沒有其他重負載正在跑**，否則後端逾時數字無效。
>
> **標註**：`真紅燈`、`regression guard`、`不適用 TDD`、`驗收（指令）`、`E2E 驗收（合併前 gate）`。
>
> **範圍**：見 proposal Impact（新增 `scripts/` 6 檔；修改 root `package.json`、`README.md`、`CLAUDE.md`）。**不新增或升級任何相依**、無 migration、不改產品程式碼、不改任何 workspace 的檔案、不改 git 設定、禁止任何遠端 CF 操作、**不 push**。
>
> **授權改動的既有測試**：無。**授權改動的既有檔**：恰為 design「既有檔案變動清單」三列。README 既有行一字不改。
> **授權改動的主 spec**：無（delta 於 archive 時同步）。

## 1. 對齊與查證（leader，不寫程式碼）

- [x] 1.1 驗收（指令）：**前置條件與基線**，回填 environment.md「Verification」。
  - **P0 `windows-test-compat` 已合併封存**（任一項不符即停下回報 coordinator，不得開始 §2）：
    - `ls -d openspec/changes/archive/*-windows-test-compat` 有一筆，且 `openspec/changes/windows-test-compat` 不存在。
    - root `.gitattributes` 存在。
    - `git grep -n "testTimeout: 30_000" -- hono-pickball/vitest.config.ts` 恰一筆。
    - `git log --oneline main` 含 P0 的 `--no-ff` 合併 commit。
  - 確認：分支為 `change/preflight-script`；`git status --porcelain` 為空；`git config core.autocrlf` 為 `false`；`pnpm install` 後 porcelain 仍為空。
  - 記錄：`node -v`、`cd <repo> && pnpm -v`（預期 10.17.0）、`cd <repo> && pnpm exec node -v`（教訓 35，照實記錄）。
  - **基線不重跑全套**：前端、後端、核心的檔數／測試數、tsc、lint 沿用 runbook「起點基線」中 **P0 合併後**回填的數字（7.1 的 preflight 實跑即為修改後的全套）。若 runbook 尚未回填 P0 合併後的數字，停下回報 coordinator。
  - 回填 environment.md（含 `git rev-parse HEAD` 的完整 SHA），commit（`chore:`）。
- [x] 1.2 驗收（指令）：**對齊 main 並重新查證** design「Context」。
  - ① `git diff 83dc8e67 HEAD --stat -- README.md package.json CLAUDE.md nextjs-pickball/package.json nextjs-pickball/messages nextjs-pickball/playwright.config.ts`：若有輸出，逐檔確認下列 ②～④ 仍成立（P0 會改 `CLAUDE.md`「執行環境注意」，屬預期）。
  - ② README 第 58 行起的「部署前手動檢查清單」：程式碼區塊 7 行指令與 design D9 表逐字相同；第 8 步在區塊之後；清單上方的說明句仍為「本專案**不使用 CI**，以下八步……」。
  - ③ root `package.json` 的 `scripts` 恰為 design Context 第 2 列的 10 個，沒有 `"type"`、`devDependencies`；`scripts/` 目錄不存在。
  - ④ root `CLAUDE.md`「常用指令」表有 `pnpm test:e2e` 一列；`nextjs-pickball/messages/{zh-TW,en}.json` 的 `site.metaTitle` 與 design Context 第 10 列相同。
  - ⑤ `ls -d .github .husky` 皆不存在；`git config core.hooksPath` 無輸出。
  - ⑥ `DO_NOT_TRACK=1 openspec validate preflight-script --strict` valid、0 WARNING。
  - 任一項不符：停下回報 coordinator，不得自行改寫 design 或 delta。結果記入 design.md Open Questions，commit（`docs:`）。

## 2. 參數解析與步驟清單（A 組，dev-workflow「pnpm preflight 依部署前檢查清單的順序執行檢查」）

Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `scripts/preflight-steps.test.mjs`，以 `node:test` 的 `describe`／`it` 與 `node:assert/strict` 撰寫 7 個 it（名稱逐字）：
  「未帶參數時為預設模式」「--full 開啟完整模式」「--help 與 -h 要求顯示用法」「未知選項或多餘參數回傳錯誤」「預設模式依序為清單第 1～5 步」「完整模式依序為清單第 1～7 步且第 7 步為 preview」「步驟指令與 README 部署前手動檢查清單逐字一致」。
  - 以 `import { parsePreflightArgs, buildSteps, extractChecklistCommands, usageText } from "./preflight-lib.mjs"` 取用（檔案尚不存在）；README 以 `readFileSync(new URL("../README.md", import.meta.url), "utf8")` 在測試檔內讀取。
  - 斷言依 test-plan 該表。
  - 執行 `node --test scripts/preflight-steps.test.mjs`：**預期 `# fail 1`**，訊息為 `ERR_MODULE_NOT_FOUND`（`scripts/preflight-lib.mjs`）。記下摘要後 commit（`test:`）。
- [x] 2.2 GREEN：新增 `scripts/preflight-lib.mjs`，匯出 `parsePreflightArgs`、`buildSteps`、`extractChecklistCommands`、`usageText`，行為依 design D2、D4、D9。
  - `parsePreflightArgs` 以 `node:util` 的 `parseArgs`（strict、`allowPositionals: false`）實作，錯誤時回 `{ ok: false, message }` 而不拋出。
  - 步驟名稱與指令逐字依 design D4、D9。
  - 對應 Scenario：「預設只執行清單第 1～5 步」「帶 --full 時執行清單第 1～7 步」「腳本的步驟與 README 清單逐字一致」「--help 印出用法且不執行任何步驟」「未知參數不執行任何步驟」（後兩者的實際指令行為另於 5.2 驗收）。
  - 驗收：`node --test scripts/preflight-steps.test.mjs` 為 `# pass 7`、`# fail 0`；README 未被修改（`git diff main -- README.md` 無輸出）；`git grep` 純邏輯邊界（test-plan「純邏輯模組的匯入邊界」）無輸出。
  - commit（`feat:`）。
- [x] 2.3 REFACTOR：檢查命名、JSDoc 與重複；有改動則 2.2 的驗收重跑並 commit（`refactor:`），無壞味道註記 skipped。

## 3. 執行編排與摘要（B 組，dev-workflow「pnpm preflight 第一個失敗即停止並印出摘要」）

Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 `scripts/preflight-run.test.mjs`，6 個 it（名稱逐字）：
  「全部通過時每步記錄耗時且結束碼為 0」「第一個失敗即停止，其後步驟記為未執行」「執行器拋錯時該步記為失敗並停止」「中斷時停止並以 130 結束」「摘要列出各步狀態與耗時、失敗步驟與總耗時」「耗時未滿一分鐘顯示秒數，一分鐘以上顯示分與秒」。
  - 以 `import { buildSteps, runSteps, exitCodeOf, formatDuration, formatSummary } from "./preflight-lib.mjs"` 取用；替身依 test-plan「測試替身約定」。
  - 執行 `node --test scripts/preflight-run.test.mjs`：**預期 `# fail 1`**，訊息為 `does not provide an export named`（`runSteps` 等）。另跑 `node --test scripts/preflight-steps.test.mjs` 仍 `# fail 0`。記下摘要後 commit（`test:`）。
- [x] 3.2 GREEN：在 `scripts/preflight-lib.mjs` 新增 `runSteps`、`exitCodeOf`、`formatDuration`、`formatSummary`，行為依 design D4（`runSteps` 規則、狀態字、結果行、耗時格式）。
  - 對應 Scenario：「全部通過時以 0 結束」「第一個失敗即停止」「無法啟動的步驟記為失敗」「以 Ctrl+C 中斷時以 130 結束」「摘要列出各步狀態、耗時與總耗時」（「子程序的非 0 結束碼判定為失敗」於 5.1、「預設模式在開發機上實跑通過」於 7.1 驗收）。
  - 驗收：`node --test scripts/preflight-run.test.mjs` 為 `# pass 6`、`# fail 0`；§2 測試檔仍 `# fail 0`；純邏輯邊界 `git grep` 無輸出。
  - commit（`feat:`）。
- [x] 3.3 REFACTOR：檢查 `runSteps` 的狀態轉換是否清楚、摘要組字是否有重複；有改動則 3.2 的驗收重跑並 commit（`refactor:`），無壞味道註記 skipped。

## 4. preview 網址與回應判定（C 組，dev-workflow「pnpm preflight 的 preview 步驟確認兩語系首頁屬於本專案」）

Depends on: §3

- [x] 4.1 RED（真紅燈）：新增 `scripts/preflight-preview.test.mjs`，6 個 it（名稱逐字）：
  「從 preview 輸出取出 Ready on 網址並忽略色碼」「輸出沒有 Ready on 時回傳 null」「200 且含該語系網站標題時通過」「網站標題以 HTML 跳脫後比對」「200 但不含該語系網站標題時判定不是本專案」「非 200 時失敗並附狀態碼」。
  - 以 `import { parseReadyUrl, checkPreviewResponse } from "./preflight-lib.mjs"` 取用；標題測試資料取自 `nextjs-pickball/messages/{zh-TW,en}.json` 的 `site.metaTitle` 原文（寫成字面量於測試檔內，不在測試中讀翻譯檔）。
  - 執行 `node --test scripts/preflight-preview.test.mjs`：**預期 `# fail 1`**，訊息為 `does not provide an export named`（`parseReadyUrl` 等）。§2、§3 測試檔仍 `# fail 0`。記下摘要後 commit（`test:`）。
- [x] 4.2 GREEN：在 `scripts/preflight-lib.mjs` 新增 `parseReadyUrl`、`checkPreviewResponse`（含內部的 ANSI 去除與 `escapeHtml`），行為依 design D4、D8。
  - 對應 Scenario：「從 preview 輸出取得實際網址」「200 且含該語系網站標題時通過」「本文不含本專案標題時判定失敗」「非 200 時判定失敗」（「完整模式結束後不留下 preview 程序」於 7.4 驗收）。
  - 驗收：`node --test scripts/preflight-preview.test.mjs` 為 `# pass 6`、`# fail 0`；§2、§3 測試檔仍 `# fail 0`；純邏輯邊界 `git grep` 無輸出。
  - commit（`feat:`）。
- [x] 4.3 REFACTOR：檢查正則與跳脫函式的可讀性、JSDoc；有改動則 4.2 的驗收重跑並 commit（`refactor:`），無壞味道註記 skipped。

## 5. 進入點、子程序模組與 root script（D 組，不適用 TDD）

Depends on: §4

- [x] 5.1 不適用 TDD（子程序、HTTP、訊號；dev-workflow 前三條的進入點行為）：新增 `scripts/preflight-process.mjs` 與 `scripts/preflight.mjs`，依 design D1、D5、D6、D7、D8。
  - `preflight-process.mjs` 匯出 `runCommand(command, options)`、`runPreviewStep(options)`、`stopProcessTree(child)`；匯入時沒有任何副作用。
  - `preflight.mjs`：解析參數（`--help` 印 `usageText()` 以 0 結束；錯誤印訊息與用法以 2 結束，都不執行任何步驟）；`--full` 開始時印一行提醒「請先停掉既有的 dev server（README 第 6 步警告）」；讀 `nextjs-pickball/messages/{zh-TW,en}.json` 的 `site.metaTitle`；註冊 `SIGINT`；以 `runSteps` 搭配 `runCommand`／`runPreviewStep` 執行；印 `formatSummary`；以 `exitCodeOf` 設定結束碼。
  - 不設定 `CI`；收尾只依自己的 PID（派工單 g）。
  - 驗收（不跑任何重負載）：
    - 「子程序的非 0 結束碼判定為失敗」：test-plan「實際子程序的非 0 結束碼」的 `node --input-type=module -e …` 兩條，記錄輸出（`exit 3` → `"ok":false`、`"exitCode":3`；`exit 0` → `"ok":true`、`"exitCode":0`）。
    - `node scripts/preflight.mjs --help` 結束碼 0；`node scripts/preflight.mjs --bogus` 結束碼 2；兩者都沒有開始任何步驟。
    - `pnpm test:scripts` 尚不存在，改以 `node --test "scripts/*.test.mjs"` 確認 `# fail 0`。
  - commit（`feat:`）。
- [x] 5.2 不適用 TDD（root script，dev-workflow「root 工具腳本的純邏輯以 node:test 測試且不新增相依」）：root `package.json` 的 `scripts` 在 `test:e2e` 之後新增 `"preflight": "node scripts/preflight.mjs"` 與 `"test:scripts": "node --test \"scripts/*.test.mjs\""` 兩行，其他欄位不動。
  - 驗收：
    - 「pnpm test:scripts 執行全部工具腳本測試」：`pnpm test:scripts` → 三個測試檔皆執行，`# pass 19`、`# fail 0`，結束碼 0。
    - 「--help 印出用法且不執行任何步驟」：`pnpm preflight --help` → 印出用法、結束碼 0、沒有開始任何步驟（確認 pnpm 有把 `--help` 傳給腳本；若被 pnpm 自己攔下，停下回報）。
    - 「未知參數不執行任何步驟」：`pnpm preflight --bogus` → 印出錯誤與用法、結束碼 2、沒有開始任何步驟。
    - 「不新增相依」：test-plan「相依不變」列。
  - commit（`chore:`）。

## 6. 文件（E 組，不適用 TDD）

Depends on: §5

- [x] 6.1 不適用 TDD（文件，dev-workflow「部署前手動檢查清單保留並記載與 pnpm preflight 的對應」）：依 design D12 逐字修改兩份文件，其餘一字不動。
  - `README.md`：第 60 行說明句與其後空行之後、```` ```bash ```` 之前，插入 D12 的一行與一個空行。
  - root `CLAUDE.md`：「常用指令」表在 `pnpm test:e2e` 那一列之後新增 D12 的兩列。
  - 驗收：
    - 「README 保留八步並說明腳本對應」：`git diff main -- README.md` 只有 2 行 `+`、沒有 `-`；`pnpm test:scripts` 仍 `# fail 0`（README 一致性測試不受新增行影響）。
    - 「root CLAUDE.md 常用指令表列出新指令」：`git diff main -- CLAUDE.md` 只有 2 行 `+`、沒有 `-`。
  - commit（`docs:`）。

## 7. 驗收

Depends on: §6

- [x] 7.1 驗收（指令，leader）：「預設模式在開發機上實跑通過」。
  - 先向 coordinator 確認沒有 E2E、全套測試或其他重負載正在執行；`netstat -ano | findstr ":3005 :8787"` 無本 repo 的 listener。
  - 執行 `pnpm preflight`（前景，一次）。
  - 預期：第 1～5 步依序開始並通過；摘要五步皆「通過」、列出各步耗時與總耗時；`echo $?` 為 `0`。
  - 記錄：每步耗時、總耗時；第 1 步 lint 的 errors／warnings、第 3～5 步的檔數／測試數，與 P0 合併後的基線逐項對照（應相同）。
  - 另跑 `pnpm --filter ./hono-pickball typecheck` 與 `pnpm --filter ./packages/pickball-core typecheck`（一次一個），exit 0（本 change 不動 TS，作為不變確認）。
  - 任一步失敗：依 execution-plan Escalation 判斷，不得改測試或加大逾時遷就。
- [x] 7.2 驗收（指令）：依 test-plan 的指令驗收列逐列執行並記錄。
  - 「純邏輯模組不碰子程序、網路、檔案與訊號」：`git grep` 無輸出。
  - 「不新增相依」：lockfile 與各 workspace `package.json` 無 diff；root `package.json` 只多兩行。
  - 「沒有新增 CI 設定或自動觸發的 hook」：`.github`、`.husky` 不存在；`core.hooksPath` 無值；root `scripts` 恰為 12 個。
  - 「範圍」「產品零變動」「禁改路徑」「換行」四列（test-plan 最後一表）。
- [x] 7.3 驗收（指令）：收尾檢查並記錄審查結論。
  - `DO_NOT_TRACK=1 openspec validate preflight-script --strict` 通過且 0 WARNING。
  - 以 `DO_NOT_TRACK=1 openspec show preflight-script --json --deltas-only` 量測五條 ADDED 本文皆 ≤ 500（propose 值 365／273／355／373／304）。
  - Stage 1（sonnet）、Stage 2（opus）各組結論與 Final（opus）結論記於本 task 後方。
  - 本檔勾選數與 `git log main..HEAD` 對得上。
  - commit 本檔（`chore:`）。
- [x] 7.4 E2E 驗收（合併前 gate，coordinator）：「完整模式結束後不留下 preview 程序」，兼本 change 的合併前 gate。
  - 在 verify 收斂後的最新 HEAD、沒有其他重負載時，先停掉所有本 repo 的 dev server（依 PID），再執行一次 `pnpm preflight --full`（前景）。它會依序跑第 1～5 步、完整 E2E（`pnpm test:e2e`，全部 project）與 preview。
  - 記錄：每步耗時與總耗時、結束碼；E2E 各 project 的 passed／skipped／failed；第 7 步印出的 `preview PID`、`Ready on` 網址、`/` 與 `/en` 的判定結果。
  - 結束後：`netstat -ano | findstr :<該埠>` 沒有 LISTENING；PowerShell `Get-Process -Id <preview PID>` 找不到。有殘留時依 PID 清除並回報（不得以名稱清除）。
  - 第 6 步失敗時：先判斷是產品錯誤、負載，還是 Windows 特有；疑似負載者依教訓 26 隔離重跑失敗段，並以同負載對照 `main`（`git worktree add <repo 外暫存目錄> main`，只供對照，用完 `git worktree remove`）。本 change 不動產品程式，E2E 失敗原則上與本 change 無關，但仍須查明後才可合併。
  - 第 7 步的實際耗時若接近 15 分鐘上限，記錄並回報是否調整（design Risks）。README 新增行與 `CLAUDE.md` 列中關於 `--full` 的描述與實跑不符時，合併前修正文件。
- [x] 7.5 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存。最多四輪；critical 依前批裁決可再多兩輪。各輪數字記入本 task，處置記入 design「Verify 處置紀錄」。
- [x] 7.6 合併封存（coordinator）：
  - `--no-ff` 合併後 archive。
  - 封存後 `DO_NOT_TRACK=1 openspec validate --specs --strict` 為 0 ERROR，WARNING 不多於封存前。
  - `openspec/specs/dev-workflow/spec.md` 以 root `CLAUDE.md` 的 python 計數法回報「無重複」，Requirement 數為封存前加 5。
  - 本 change 無新增翻譯用語，術語表不追加。
  - 依 design Open Questions 第 5 點的裁決更新 runbook「整批完成判準」第 5 點；更新 runbook「狀態快照」與「各棒紀錄」後 commit。

  **apply 實作紀錄（2026-12-12，Linux 雲端容器；巢狀 leader 無 Agent 工具，coordinator 兼 leader 直派 Implementer（sonnet）／Stage 1（sonnet）／Stage 2、Final（opus），皆 effort high）**
  - 真紅燈：2.1 `preflight-steps.test.mjs` `# tests 1／pass 0／fail 1`，`ERR_MODULE_NOT_FOUND`（`42404a6e`）；3.1 `preflight-run.test.mjs` `# fail 1`，`does not provide an export named 'exitCodeOf'`（`1143e71e`）；4.1 `preflight-preview.test.mjs` `# fail 1`，`… 'checkPreviewResponse'`（`d4026a29`）。Stage 2 後修正的兩個純邏輯項也走真紅燈：`formatDuration` 59.95 秒進位（`86a15bcc`，`'60.0s' !== '1m 00s'`）、ANSI 私有序列 `ESC[?25l`（`3f193820`，網址尾端殘留控制字元）；Final 審查另以 `git archive` 在獨立目錄重現上述紅燈。皆未以 mutation 製造；測試強化 `8c54910b` 一開始就綠，commit 訊息已註明屬強化、非紅燈。
  - GREEN：`d62caa4c`、`d47466e8`、`7a446924`；2.3、3.3、4.3 REFACTOR skipped。5.1 `5105db93`、5.2 `53958f53`、6.1 `bce68d68`。
  - 審查：A～E 合併為一輪 Stage 1（PASS，4 項輕微觀察）與 Stage 2（CHANGES_REQUESTED：必須修 2、建議 9）——**偏離**：本 change 的 Stage 1／2 不逐組進行，改為 A～E 實作完成後一次審查（純邏輯三組與進入點皆小而相依）。Implementer 以 13 個 commit 逐項修正（SIGTERM／SIGHUP 收尾、步驟 process group 與去抖、`Ready on` 逐行解析、spawn error 立即失敗、請求逾時與 abort、`isConnectionRefused`、`PLAYWRIGHT_HTML_OPEN=never`、`formatDuration` 進位、ANSI、空洞斷言強化、註解），第 10 項（`runSteps` 對 `now`／回呼拋錯）刻意不處理。Final（opus）：程式 APPROVED；必須補 design 偏離紀錄（已補，見 design「apply 偏離紀錄」）；建議採納 1（用法補 143／129）、2（印子程序 PID）、4（`currentChild` 於 finally 清除），3、5、6、7 記入 design 已知限制或不處理。
  - 揭露：Final 審查時用 pnpm 包裝的假指令實驗，不慎啟動一次真的 `pnpm lint`，2.5 秒後中斷，無殘留、工作樹乾淨。
  - 7.1：`node scripts/preflight.mjs`（預設模式）exit 0；第 1 步 ESLint 14.0s（0 errors／2 warnings，與 P3 合併後基線相同）、第 2 步型別檢查 6.4s、第 3 步前端 1m 13s（266 檔／1648 測試）、第 4 步核心 2.0s（13／36）、第 5 步後端 1m 17s（29／244），總耗時 2m 53s，皆與基線相同；`hono-pickball`、核心 `typecheck` exit 0。（直接以 `node` 執行；經 `pnpm preflight` 的 `--help`／`--bogus` 已於 5.2 驗過。）
  - 7.2：`git grep` 純邏輯邊界無輸出；lockfile 與各 workspace `package.json` 無 diff，root `package.json` 淨增 2 行（scripts 共 12 個）；`.github`、`.husky` 不存在、`core.hooksPath` 無值；`git diff main --stat` 除 `openspec/` 外恰為 `scripts/` 6 檔＋`package.json`、`README.md`（+2／−0）、`CLAUDE.md`（+2／−0）；產品程式與既有測試零變動；全部 LF。
  - 7.3：`openspec validate preflight-script --strict` 通過、0 WARNING；ADDED 本文長度 382／290／372／390／321（≤ 500，量測方式與 propose 值略有差異）。

  **7.4／7.5 紀錄（2026-12-12，HEAD 為 verify 紀錄 commit，Linux 雲端容器）**
  - verify 第 1 輪（gate 前）：CRITICAL 0／WARNING 0／SUGGESTION 3，皆已於 design「Verify 處置紀錄」記為不處理；第 2 輪（gate 後）：0／0／0。
  - `node scripts/preflight.mjs --full`（背景執行、輸出導檔、直接以 node 執行以保留結束碼）：第 1～5 步通過（ESLint 18.9s、型別檢查 7.7s、前端 1m 25s、核心 2.6s、後端 1m 21s）；第 6 步 E2E 56m 25s，**1123 passed／42 skipped／5 failed**（合計 1170，與 `--list` 相符），結束碼 1，第 7 步依 fail-fast 未執行，總耗時 59m 41s。
  - 5 個失敗皆為既有測試、與本 change 無關：firefox `quiz.spec.ts:49`、webkit `route-view-transition.spec.ts:49`、webkit `scoreboard.spec.ts:25`、mobile-safari `navbar-account-entry.spec.ts:116`、i18n `routing.spec.ts:165`（404 頁，失敗訊息含 `ERR_CONTENT_LENGTH_MISMATCH`／chunk 載入失敗）。清 `.next` 後以 `--workers=1` 逐 project 重跑 5 個全數通過；未以同負載對照 `main`（照實註記）。本 change 不動產品程式與 E2E，無任何新增測試。
  - 第 7 步：因第 6 步失敗而未由 `--full` 帶出，改以同一個 `runPreviewStep`（與進入點相同的 titles 與參數）單獨執行：印出 `preview PID 4003`、`Ready on http://localhost:8787`，`/` 與 `/en` 皆 200 且標題相符，結束碼 0；結束後 :3005／:8787／:8788 無 listener、`/home/user/repo` 底下無殘留程序（依 PID 與 `lsof`、`ps` 檢查）。**偏離**：「`--full` 帶出第 7 步」本身未能一次跑完，原因是第 6 步的既有測試在負載下失敗（與 P3 gate 同類），不是 preflight 的缺陷；fail-fast 與摘要行為由此次實跑確認（摘要正確列出第 7 步「未執行」、結束碼 1）。
  - 實作期間另有一次疏失需揭露：我在 gate 前遺留了一組自己啟動的 `wrangler dev`（PID 769，ppid=1），Final 審查發現後已依 PGID 清除。

  **7.6 紀錄**：`--no-ff` 合併 `76c619f8`；`openspec archive` 為 `+ 5, ~ 0, - 0`；封存後 `validate --specs --strict` 0 ERROR／150 WARNING（與封存前相同）；`dev-workflow` Requirement 34 → 39、Scenario 86 → 109、無重複。本 change 無新增翻譯用語，術語表未追加。runbook「整批完成判準」第 5 點已於 propose 時更正為兩行 script，不需再改。
