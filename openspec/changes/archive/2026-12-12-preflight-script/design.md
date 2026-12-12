# Design: preflight-script

## Context

本機為 Windows 10（Git Bash 與 PowerShell，i5-8300H 四核），見 `session-ops-runbook-p1-p7.md` 裁決 D5、D6 與教訓 33～36。下表除特別註明者外，皆為 propose 撰寫時在 `main@83dc8e67` 的實測或讀檔結果。

| # | 項目 | 現況 |
|---|---|---|
| 1 | 部署前清單 | `README.md` 第 58 行「部署前手動檢查清單」：第 63～69 行的 `bash` 程式碼區塊列出第 1～7 步，每行格式為「指令＋空白＋`# N. 說明`」；第 72 行為第 7 步的 curl 說明；第 74～77 行為第 6 步的 ⚠️ 警告；第 79 行為第 8 步（人工確認部署順序與 push 後檢查）。 |
| 2 | root scripts | root `package.json` 的 `scripts` 恰 10 個：`dev`、`dev:web`、`dev:api`、`build`、`lint`、`typecheck`、`test`、`test:web`、`test:api`、`test:e2e`。沒有 `devDependencies`，沒有 `"type"` 欄位（預設 CommonJS）。 |
| 3 | root 工具鏈 | root 沒有 `tsconfig.json`、沒有 ESLint 設定；`node_modules/` 只有 `.pnpm/` 等 pnpm 內部檔，**沒有** `typescript`、`eslint`、`@types/node`。ESLint 設定在 `nextjs-pickball/eslint.config.mjs`，只涵蓋該 workspace。`pnpm -r exec tsc --noEmit` 只跑三個 workspace。 |
| 4 | root 測試 | root 沒有測試框架；`pnpm test` 為 `pnpm -r test`，只涵蓋三個 workspace（`dev-workflow`「根層彙總指令必須涵蓋所有 workspace」）。 |
| 5 | CI 與 hook | repo 沒有 `.github/`、`.husky/`；`git config core.hooksPath` 沒有值；`.git/hooks/` 只有 sample。 |
| 6 | Node 版本 | Git Bash 的 `node -v` 為 22.22.2；pnpm 實際跑在 Node 24.15.0（教訓 35）。兩者都內建 `node:test`、`util.parseArgs`、`fetch`、`AbortSignal.timeout`。 |
| 7 | Windows spawn | 實測 Node 22.22.2：`spawnSync("pnpm.cmd", ["-v"])` 得到 `EINVAL`（Node 的安全修正，不帶 shell 不能直接執行 `.cmd`）；`spawnSync("pnpm -v", { shell: true })` 在 repo 內得到 `10.17.0`；`spawnSync("exit 3", { shell: true })` 的結束碼為 3。 |
| 8 | node:test 行為 | 在 scratchpad 實測 Node 22.22.2：`npm run` 執行 `node --test \"scripts/*.test.mjs\"`（package.json 內以 `\"` 包住）可在 Windows 的 cmd.exe 下展開 glob，跑到兩個檔。測試檔匯入不存在的模組時，該檔以 `ERR_MODULE_NOT_FOUND` 失敗；匯入不存在的具名匯出時，以 `SyntaxError: The requested module … does not provide an export named …` 失敗；兩者都計為 `# fail 1`。`util.parseArgs` 的 strict 模式遇未知選項丟 `ERR_PARSE_ARGS_UNKNOWN_OPTION`。 |
| 9 | preview 輸出 | `nextjs-pickball` 的 `preview` script 為 `opennextjs-cloudflare build && opennextjs-cloudflare preview`（`@opennextjs/cloudflare` 1.19.11，內部執行 `wrangler dev`，wrangler 4.99.0）。歷史實測輸出為 `[wrangler:info] Ready on http://localhost:8787`（`openspec/changes/archive/2026-09-03-matchmaker-scoreboard-binding/tasks.md` 第 497 行）與 `Ready on http://localhost:8788`（`2026-11-08-google-oauth-launch/tasks.md` 第 142 行）。README 第 72 行：預設埠 8787 被佔用時會改用其他埠。 |
| 10 | 頁面標題 | `nextjs-pickball/app/[locale]/layout.tsx` 的 `generateMetadata` 以 `site.metaTitle` 為 `title`。`zh-TW.json` 為「匹克球新手完全入門：規則與球拍選購一次搞懂」，`en.json` 為「Pickleball for Beginners: Rules and Paddle Buying Guide」，兩者都不含需要 HTML 跳脫的字元。`/` 由中間件改寫（不是轉址）到 `/zh-TW`，`/en` 直接對應（`dev-workflow`「部署前檢查清單涵蓋英文版」）。 |
| 11 | 教訓 31 | preview 的埠曾被別的專案佔用，curl 照樣回 200 而誤判；須以頁面內容確認打到的是本專案（`docs/scoring-mode-runbook-c1-c3.md`）。 |
| 12 | Playwright | `nextjs-pickball/playwright.config.ts` 兩組 `webServer` 皆為 `reuseExistingServer: !process.env.CI`；project 共 8 個：`chromium`、`firefox`、`webkit`、`mobile-chrome`、`mobile-safari`、`user-data`、`recording`、`i18n`。 |
| 13 | ESLint hook | `.claude/settings.json` 的逐檔 ESLint 只比對 `*/nextjs-pickball/*.{ts,tsx,js,jsx,mjs,cjs}`；本 repo 路徑為 `…/hono-nextjs-pickball/…`，root `scripts/` 不含 `/nextjs-pickball/` 段，不會觸發 lint。Stop hook 只跑三個 workspace 的 tsc，不涵蓋 root `scripts/`。 |
| 14 | P0 依賴 | runbook 起點基線：`main` 在這台機器上前端 1 failed（路徑分隔符）、後端 3～6 failed（逾時），由 P0 `windows-test-compat` 處理，**propose 時尚未合併**（`openspec/changes/windows-test-compat/` 仍在、root 沒有 `.gitattributes`、`hono-pickball/vitest.config.ts` 沒有 `testTimeout`）。 |

約束：
- 不新增相依、不新增 workspace、不改產品程式碼。
- 實作期間不跑 E2E、不跑 preview（使用者指示）；重負載一次一個、前景執行（裁決 D6）。
- 不用 git worktree 實作，在主 repo 的 `change/preflight-script` 分支進行。

## Goals

- 一個指令跑完 README 清單第 1～5 步；`--full` 跑完第 1～7 步。指令與 README 逐字相同，且以測試鎖住兩者不漂移。
- 第一個失敗即停；每步與總計的耗時一目了然；結束碼可被其他工具判讀。
- preview 步驟自動化，且只認自己啟動的 preview、只關自己啟動的 process tree。
- 編排、解析、格式化等邏輯走真紅燈 TDD；碰 process 的部分盡量薄。
- Windows 與 macOS 皆可執行，不新增相依。

## Non-Goals

- 不加 CI、不加 git hook、不加任何自動觸發（使用者定案；`dev-workflow`「部署前品質門檻」）。
- 不取代、不改寫 README 清單的既有步驟；第 8 步不自動化。
- 不偵測、不重啟、不結束既有的 dev server（README 第 6 步的警告照舊）。
- 不在 preview 前清 `.next`（README 第 7 步沒有這一步；見 Risks）。
- 不提供 `--from`、`--only`、`--skip`、`--port`、平行執行（D2）。
- 不把 root `scripts/` 納入 ESLint 或 tsc（D10）。
- 不改 root `pnpm test`（D3、Open Questions 第 4 點）。

## Decisions

### Decision D1: 腳本放 root `scripts/`，拆成三個 `.mjs` 模組

**Choice**：
- `scripts/preflight.mjs`：進入點。解析參數、讀翻譯檔取得標題、註冊 Ctrl+C、依序呼叫步驟、印出、設定結束碼。
- `scripts/preflight-process.mjs`：所有碰作業系統的動作。`runCommand`（執行一步並回傳結束碼）、`runPreviewStep`（啟動 preview、等就緒、發請求、收尾）、`stopProcessTree`（依 PID 結束 process tree）。
- `scripts/preflight-lib.mjs`：純邏輯（D4），不匯入 `node:child_process`、`node:fs`，不呼叫 `fetch`，不碰 `process` 的事件、輸出與結束。
- 副檔名用 `.mjs`：root `package.json` 沒有 `"type": "module"`，用 `.mjs` 不必改它。
- root `package.json` 加 `"preflight": "node scripts/preflight.mjs"`。

**Rationale**：preflight 橫跨三個 workspace，放任何一個 workspace 都不對；root `scripts/` 是慣例位置。把 process 相關的函式獨立成 `preflight-process.mjs`，指令驗收可以直接匯入 `runCommand` 實測，而不會觸發進入點的 `main()`。

**Alternatives considered**：
- 單一檔：進入點要靠 `import.meta.url` 與 `process.argv[1]` 比對才能避免匯入時執行，Windows 的磁碟代號大小寫會讓比對不穩；也無法把純邏輯隔離測試。
- 放 `nextjs-pickball/scripts/`：會被該 workspace 的 ESLint 與 tsc 掃到（`.mjs` 在 lint 範圍內），但工具本身與前端無關。
- TypeScript：root 沒有 `typescript` 與 tsconfig（Context 第 3 列），寫成 `.ts` 也不會被型別檢查，還要依賴 Node 的 type stripping。
- shell script：Windows 與 macOS 要各寫一份（使用者定案不用）。

### Decision D2: 選項只有 `--full` 與 `--help`／`-h`

**Choice**：`--full` 加上第 6、7 步；`--help`、`-h` 印用法後以 0 結束；其他選項或位置參數印錯誤與用法、以 2 結束、不執行任何步驟。以 `util.parseArgs`（strict）解析。

**Rationale**：腳本的價值在於「照清單全部跑一遍」。只跑某幾步的需求，README 的單行指令本來就能做；`--from` 會讓人習慣跳過前面失敗的步驟。未知選項直接拒絕，避免打錯字（例如 `--ful`）時默默跑成預設模式。

**Alternatives considered**：
- `--from <N>`：E2E 失敗後想從第 6 步重跑時方便，但一個指令就是 `pnpm test:e2e`，不值得增加面積。
- `--only`／`--skip`：同上，且違反「照清單跑」。
- 未知選項只警告：`--ful` 會跑成預設模式而少跑 E2E 與 preview，結果看似通過，風險高於不便。

### Decision D3: 純邏輯以 Node 內建 `node:test` 測試，放 root `scripts/`，以 `pnpm test:scripts` 執行

**Choice**：
- 測試檔與被測模組同放 root `scripts/`：`preflight-steps.test.mjs`（§2）、`preflight-run.test.mjs`（§3）、`preflight-preview.test.mjs`（§4）。每組一個檔，後一組的 RED 不會讓前一組的測試無法載入。
- 以 `node:test` 的 `describe`／`it` 與 `node:assert/strict` 撰寫，it 名稱為繁體中文（與 workspace 測試的慣例一致）。
- root `package.json` 加 `"test:scripts": "node --test \"scripts/*.test.mjs\""`（Context 第 8 列已實測 Windows 可用）。
- root `test` 維持 `pnpm -r test`，不串接 `test:scripts`。

**Rationale**：零相依、零設定；Windows 與 macOS 行為相同；執行一次約 1～2 秒，適合 TDD 的紅綠循環。

**與既有 Requirement 的關係**：
- 「根層彙總指令必須涵蓋所有 workspace」：範圍是 `pnpm-workspace.yaml` 的三個 workspace。`scripts/` 不是 workspace，root `test`、`build`、`typecheck` 也都不改，**不牴觸，不需要 MODIFIED**。代價是 `pnpm test` 不會跑工具腳本測試，在新 Requirement「root 工具腳本的純邏輯以 node:test 測試且不新增相依」明文寫出，並在 root `CLAUDE.md` 的 `pnpm test:scripts` 那一列註明「不在 `pnpm test` 範圍內」。是否串進 `pnpm test` 列為 Open Questions 第 4 點。
- 「單檔測試指令必須能過濾出單一測試檔」：該 Requirement 規範 workspace 的 vitest。工具腳本的單檔執行為 `node --test scripts/<檔名>`，不經 pnpm，不會有 `--` 的問題。
- 「部署前品質門檻」：preflight 只執行清單的一部分，清單仍是唯一門檻，不需修改（D12）。

**Alternatives considered**：
- **放進 `packages/pickball-core/test/`，以既有 vitest（node 環境）執行**：不需新 script；但核心套件是前後端共用的產品邏輯（`pickball-core` capability），放開發工具的測試會模糊其邊界；測試要跨套件匯入 `../../scripts/`；核心的測試數基線（13 檔／36 測試）會被開發工具的測試改變；核心 `test/tsconfig.json` 會把 `.mjs` 的匯入納入型別檢查範圍，要另外處理。否決。
- **放進 `nextjs-pickball`，以前端 vitest（happy-dom）執行**：前端全套單次 4～5 分鐘，不適合紅綠循環；happy-dom 環境與 Node 腳本不符；同樣要跨 workspace 匯入，且前端 tsconfig 的 `**/*.ts` 會把匯入納入 tsc。否決。
- **新增第四個 workspace（例如 `tools/`）並安裝 vitest**：會改 `pnpm-lock.yaml` 與 `pnpm-workspace.yaml`，等於新增相依；也要同步改所有寫著「三個 workspace」的文件、spec 與 Stop hook 的說明。違反「不得新增相依」。否決。

### Decision D4: 純邏輯的 API

`scripts/preflight-lib.mjs` 匯出下列函式；型別以 JSDoc 註記（D10）。

| 函式 | 輸入 → 輸出 | 測試組 |
|---|---|---|
| `parsePreflightArgs(argv)` | `string[]` → `{ ok: true, full, help }` 或 `{ ok: false, message }` | §2 |
| `buildSteps({ full })` | → `Step[]`，`Step = { number, name, command, kind }`，`kind` 為 `"command"` 或 `"preview"` | §2 |
| `extractChecklistCommands(markdown)` | README 全文 → `{ number, command }[]`（只取「### 部署前手動檢查清單」之後第一個 ```` ```bash ```` 區塊中符合「指令＋空白＋`# N.`」的行） | §2 |
| `usageText()` | → 用法說明字串（列出 `--full`、`--help`、`-h` 與結束碼） | §2 |
| `runSteps(steps, { execute, now, onStepStart, onStepEnd })` | 依序 `await execute(step)`；`execute` 回傳 `{ ok, exitCode, interrupted?, detail? }` 或拋錯 → `{ results, totalMs }` | §3 |
| `exitCodeOf(results)` | → 有中斷為 130、有失敗為 1、否則 0 | §3 |
| `formatDuration(ms)` | 未滿 60 秒 → `12.3s`（一位小數）；60 秒以上 → `4m 05s`（秒數補零） | §3 |
| `formatSummary({ results, totalMs })` | → 多行字串（格式見下） | §3 |
| `parseReadyUrl(text)` | 去除 ANSI 色碼後找 `Ready on (https?://\S+)` → 網址或 `null` | §4 |
| `checkPreviewResponse({ path, status, body, expectedTitle })` | → `{ ok: true }` 或 `{ ok: false, reason }` | §4 |

`StepResult = { step, status, durationMs, exitCode, detail }`，`status` 為 `"passed"`、`"failed"`、`"interrupted"`、`"skipped"`；`skipped` 的 `durationMs` 為 `null`。

`runSteps` 的規則：
- 每步前後呼叫 `onStepStart(step)`、`onStepEnd(result)`（可省略）。
- `execute` 回傳 `ok: false` → `failed`，停止；拋錯 → `failed`，`detail` 為錯誤訊息，停止；`interrupted: true` → `interrupted`，停止。停止後的步驟一律 `skipped`、不呼叫 `execute`。
- 耗時以注入的 `now()` 相減；`totalMs` 為第一次與最後一次 `now()` 之差。

步驟名稱（`buildSteps` 定稿）：1 `ESLint`、2 `型別檢查`、3 `前端單元測試`、4 `核心套件單元測試`、5 `後端單元測試`、6 `Playwright E2E`、7 `preview 整合驗證`。第 7 步 `kind` 為 `"preview"`，其餘為 `"command"`。

摘要格式（`formatSummary` 定稿；狀態字為「通過」「失敗」「中斷」「未執行」）：

```
── preflight 摘要 ──
  1. ESLint              通過    12.3s
  2. 型別檢查            通過    1m 05s
  3. 前端單元測試        失敗    4m 12s（結束碼 1）
  4. 核心套件單元測試    未執行
  5. 後端單元測試        未執行
結果：第 3 步「前端單元測試」失敗
總耗時 5m 29s
```

全部通過時結果行為「結果：全部通過（第 1～5 步）」或「（第 1～7 步）」；中斷時為「結果：第 N 步「名稱」被中斷」。`detail` 有值時接在該步之後一行縮排印出。測試只斷言上述關鍵子字串，不斷言欄寬。

**Rationale**：執行編排以注入的 `execute` 與 `now` 運作，fail-fast 與摘要可以完整單元測試；`preflight-process.mjs` 只剩「啟動、等待、回報結束碼」。

**Alternatives considered**：
- 在 `runSteps` 內直接 spawn：無法不碰 process 地測試 fail-fast。
- 摘要以表格套件排版：違反不新增相依；中文全形字的欄寬本來就難以對齊，測試不斷言欄寬。

### Decision D5: Windows 上以 `shell: true` 執行與 README 相同的指令字串

**Choice**：`runCommand(command, { cwd })` 以 `spawn(command, { shell: true, cwd: repoRoot, stdio: "inherit", env: process.env })` 執行，`command` 即 `buildSteps` 的字串（與 README 逐字相同）。`cwd` 固定為 repo root（由 `import.meta.url` 推得），確保 pnpm 在 repo 內執行（教訓 34）。不傳 args 陣列（Node 對「`shell: true` 又傳 args 陣列」會發出棄用警告）。子程序 `error` 事件（無法啟動）時 reject；`exit` 時 resolve `{ ok: code === 0, exitCode: code, signal }`。

**Rationale**：
- Windows 不帶 shell 執行 `pnpm.cmd` 會 `EINVAL`（Context 第 7 列）；帶 shell 時 `pnpm` 由 cmd.exe 從 PATH 解析，與人手打指令完全相同，pnpm 版本也與手打相同（repo 內為 10.17.0）。
- **跳脫**：七個指令都是固定字面量，只含英數、`.`、`/`、`-`、`:`，沒有空白或 shell 特殊字元；使用者輸入只有選項，未知選項一律拒絕（D2），不會有任何外部字串拼進指令。§2 的 README 一致性測試也同時鎖住指令內容。
- cmd.exe 會把子程序的結束碼原樣傳回（Context 第 7 列 `exit 3` → 3）。

**Alternatives considered**：
- `spawn(process.execPath, [process.env.npm_execpath, ...args])`：不經 cmd.exe，但 `npm_execpath` 只在經 `pnpm preflight` 執行時才有，直接 `node scripts/preflight.mjs` 時要另寫一條路；也要把指令拆成陣列，與 README 字串的一致性要另外維持。
- `cross-spawn` 等套件：新增相依。

### Decision D6: 第 1～6 步的輸出直接串流；preview 步驟輸出轉印並同時解析

**Choice**：
- 第 1～6 步 `stdio: "inherit"`：輸出即時出現在終端機，保有 vitest／Playwright 的 TTY 色彩與進度；stdin 也繼承（見 D7 的 cmd.exe 提示）。
- 第 7 步 `stdio: ["ignore", "pipe", "pipe"]`：stdout、stderr 逐塊原樣寫回終端機，同時保留最後約 4 KB 的文字，以 `parseReadyUrl` 尋找網址（避免 `Ready on` 被切在兩塊之間時漏判）。stdin 用 `ignore`，wrangler 不會進入互動模式。

**Rationale**：前端單元測試約 4～5 分鐘、E2E 數十分鐘，只在失敗時才印會讓人以為卡住，也要在記憶體中保存大量輸出；串流後，失敗訊息就在摘要正上方。

**Alternatives considered**：
- 全部緩衝、失敗才印：如上，否決。
- 同時寫入 log 檔：需求沒有要求，要處理路徑與清理，不做。

### Decision D7: Ctrl+C 與 process 收尾

**Choice**：
- 進入點註冊 `SIGINT`（Windows 上 Node 會把 Ctrl+C 轉成 `SIGINT`）。
- **第一次 Ctrl+C**：標記為中斷。
  - 第 1～6 步的子程序與 preflight 同屬一個終端機（POSIX 為同一個 process group，Windows 為同一個 console），會自己收到 Ctrl+C；preflight 不另外結束它們，只等它們結束。
  - 正在跑 preview 時，立即以 `stopProcessTree` 結束它。
  - 目前的子程序結束後，該步記為 `interrupted`，印摘要，以 130 結束。
- **第二次 Ctrl+C**：以 `stopProcessTree` 結束目前子程序的 process tree（處理子程序不理會 Ctrl+C 的情況）。
- `stopProcessTree(child)`：
  - Windows：`spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"])`。由 Node 直接執行 `taskkill.exe`，不經 Git Bash，`/PID` 等參數不會被改寫成路徑。
  - 其他平台：preview 以 `detached: true` 啟動而自成 process group，以 `process.kill(-child.pid, "SIGTERM")` 結束整個 group，10 秒後仍未結束再送 `SIGKILL`。
  - 一律只用自己 `spawn` 得到的 PID；**不得**以名稱（`taskkill /IM`、`pkill`）或埠號（`netstat` 查 PID）尋找 process。
- preview 結束後，每秒對 ready 網址發一次請求，最多 30 秒，直到連線被拒；仍有回應時該步判定失敗，訊息含網址與 PID，請人手動確認。

**Rationale**：preview 是 `pnpm → cmd/sh → opennextjs-cloudflare → wrangler → workerd` 的多層 process tree，只結束最上層會留下 workerd 佔埠。依 PID 結束 tree 符合「只關自己啟動的」，也符合沿用的硬規則 7（只 kill 路徑含本 repo 的 PID）的精神。

**Alternatives considered**：
- `child.kill()`：只結束最上層的 shell，Windows 上會留下孫程序。
- 以埠號找出 process 再結束：可能誤殺別的專案（教訓 31 的情境），使用者明令禁止。
- 第 1～6 步也以 `detached` 啟動並由 preflight 轉送訊號：Windows 上 `detached` 會另開 console，行為更難預測；同一終端機的 Ctrl+C 已足夠。

### Decision D8: preview 步驟的就緒判定與內容確認

**Choice**（`runPreviewStep`，於 `preflight-process.mjs`）：
1. 以 `shell: true`、`detached: process.platform !== "win32"` 啟動 `pnpm --filter ./nextjs-pickball preview`，印出 `preview PID <pid>`。
2. 等待 `parseReadyUrl` 取得網址；上限 `PREVIEW_READY_TIMEOUT_MS = 15 分鐘`（含 OpenNext build；這台機器較慢）。逾時、或子程序先結束（例如 build 失敗）→ 失敗，訊息含原因與結束碼。
3. 依序對 `/`（期望 `zh-TW.json` 的 `site.metaTitle`）與 `/en`（期望 `en.json` 的 `site.metaTitle`）發 `fetch(new URL(path, url), { redirect: "manual", signal: AbortSignal.timeout(60_000) })`，以 `checkPreviewResponse` 判定並印出每條結果。標題由進入點在啟動時讀 `nextjs-pickball/messages/{zh-TW,en}.json` 取得，再傳入 `runPreviewStep`。
4. 不論第 2、3 步成敗，執行 D7 的收尾。只有兩條都通過且收尾確認成功，這一步才算通過。

`checkPreviewResponse` 規則：`status !== 200` → 失敗，原因為「`<path>` 回應 `<status>`，預期 200」；本文不含 `escapeHtml(expectedTitle)` → 失敗，原因為「`<path>` 的回應不含本專案標題，可能打到別的服務」；否則通過。`escapeHtml` 依 React 的文字跳脫規則處理 `&`、`<`、`>`、`"`、`'`（`&amp;`、`&lt;`、`&gt;`、`&quot;`、`&#x27;`）。

**Rationale**：
- 網址取自自己啟動的程序的輸出，不假設 8787，也不會連到別人佔用的埠（教訓 31）。
- `redirect: "manual"` 與 README 的 curl（不帶 `-L`）語意一致：`/` 若變成轉址就該失敗，而不是被跟隨後誤判 200。
- 標題來自翻譯檔，不在腳本內寫死；兩語系各自比對，同時驗證中間件與語系路由。

**Alternatives considered**：
- 只看 200：教訓 31 的誤判情境。
- 比對 `<html lang>`：語系值寫在 `nextjs-pickball/i18n/html-lang.ts`（TypeScript），腳本無法直接匯入，要在腳本內重複一份。
- 以 `--port` 固定埠：改變了 README 第 7 步的指令，且埠仍可能被佔用。

### Decision D9: 步驟與 README 清單逐步對照，並以測試鎖住

| 清單 | README 的指令（第 63～69 行，逐字） | 預設 | `--full` | `kind` |
|---|---|:-:|:-:|---|
| 1 | `pnpm lint` | ✓ | ✓ | command |
| 2 | `pnpm -r exec tsc --noEmit` | ✓ | ✓ | command |
| 3 | `pnpm --filter ./nextjs-pickball test --run` | ✓ | ✓ | command |
| 4 | `pnpm --filter ./packages/pickball-core test --run` | ✓ | ✓ | command |
| 5 | `pnpm test:api --run` | ✓ | ✓ | command |
| 6 | `pnpm test:e2e` | — | ✓ | command |
| 7 | `pnpm --filter ./nextjs-pickball preview`，加上 D8 的就緒等待、兩語系確認與收尾（取代 README 第 72 行的手動 curl） | — | ✓ | preview |
| 8 | 人工：部署順序與 push 後確認 | — | — | 不執行 |

§2 的 it「步驟指令與 README 部署前手動檢查清單逐字一致」以 `extractChecklistCommands` 讀 README，與 `buildSteps({ full: true })` 的編號與指令逐一比對。日後任何一方單獨修改都會紅。

root `CLAUDE.md`「部署前檢查」的描述（lint → tsc → 前端 unit → 核心套件 unit → 後端 unit → e2e → preview → 部署順序）與 README 的順序一致。查到的其他不一致列入 Open Questions 第 1～3 點，本 change 不改 README 既有步驟。

### Decision D10: 腳本不納入 ESLint 與 tsc，以 `.mjs`＋JSDoc 撰寫

**Choice**：不新增 root tsconfig 或 ESLint 設定。以 JSDoc 註記參數與回傳型別，僅供閱讀與編輯器提示；**不加 `// @ts-check`**。

**Rationale**：
- root 沒有 `@types/node`（Context 第 3 列），加 `// @ts-check` 會讓編輯器對 `process` 等全域變數報錯，是雜訊而不是保護。
- 要真的檢查，就得新增 root tsconfig 並借用某個 workspace 的 `typescript`，且 `pnpm -r exec tsc` 不會涵蓋 root，等於多一份沒人執行的設定（與「根層彙總指令必須涵蓋所有 workspace」反對死設定的理由相同）。
- 純邏輯有 19 個單元測試；進入點與 process 模組以指令驗收與實跑驗收。

**Alternatives considered**：
- 新增 root `tsconfig.json`（`allowJs`、`checkJs`）並在 root 加 `typecheck:scripts`：要指向某個 workspace 的 `typescript` 與 `@types/node`，路徑脆弱，且不在 Stop hook 與 `pnpm typecheck` 內。
- 擴充 `nextjs-pickball/eslint.config.mjs` 以涵蓋 `../scripts`：flat config 以該 workspace 為根，範圍外的檔案會被忽略，要改 lint 指令的工作目錄，牽動前端 lint 的既有行為。

### Decision D11: TDD 分層

- **真紅燈**（3 個）：2.1、3.1、4.1。
  - 2.1：測試匯入尚不存在的 `./preflight-lib.mjs`，預期 `ERR_MODULE_NOT_FOUND`、`# fail 1`。
  - 3.1、4.1：測試匯入 `preflight-lib.mjs` 尚未提供的具名匯出，預期 `SyntaxError: … does not provide an export named …`、`# fail 1`。
  - 這三種紅燈都是「實作不存在」造成的真失敗（Context 第 8 列已實測其訊息），不是語法錯誤或測試寫錯。前一組的測試檔照常全過。
- 本 change 的 RED 不產生 TypeScript 錯誤（`scripts/` 不在任何 tsconfig 內），主 repo 的 Stop hook 不受影響，RED commit 與 GREEN 之間可以停在不同派工。
- **不適用 TDD**：`preflight.mjs`、`preflight-process.mjs`（子程序、HTTP、訊號）、root `package.json` 的兩行、文件。以指令驗收與實跑驗收。
- **SHALL NOT** 以改斷言、暫時改實作再改回等 mutation 方式製造紅燈。

### Decision D12: 文件改動（定稿，逐字）

**README.md**：在第 60 行「本專案**不使用 CI**，以下八步在推送前手動跑過（順序刻意由快到慢，讓失敗盡早出現）：」與第 61 行空行之後、第 62 行 ```` ```bash ```` 之前，插入下列一行與一個空行；其他行一字不動，清單仍為八步：

```
第 1～5 步可改用 `pnpm preflight` 一次依序執行（第一個失敗即停，最後列出各步耗時與總耗時）；`pnpm preflight --full` 再加第 6、7 步，第 7 步由腳本自動啟動 preview，確認 `/`、`/en` 皆 200 且內容屬於本專案後關閉。第 8 步仍須人工；腳本只是輔助，本清單仍是部署前的唯一關卡。
```

**root `CLAUDE.md`**：「常用指令」表在 `pnpm test:e2e` 那一列之後新增兩列，其餘不動：

```
| `pnpm preflight` | 依序執行 `README.md`「部署前手動檢查清單」第 1～5 步（指令與清單逐字相同），第一個失敗即停，最後印出各步耗時與摘要；`--full` 再加第 6 步 E2E 與第 7 步 preview（自動啟動，確認 `/`、`/en` 皆 200 且屬於本專案後關閉）。第 8 步仍為人工 |
| `pnpm test:scripts` | 以 Node 內建 `node:test` 跑 root `scripts/*.test.mjs`（preflight 的純邏輯；不在 `pnpm test` 範圍內） |
```

- 「部署前品質門檻」不需 MODIFIED：它要求 README 維護手動清單、清單是唯一門檻、不使用 CI；本 change 保留清單、不加 CI，只新增輔助腳本。
- 「部署前檢查清單涵蓋英文版」不受影響：第 7、8 步原文不變，步驟數仍為 8。
- `--full` 相關的文字在 coordinator 合併前實跑（tasks 6.5）後才算驗證；實跑結果與文字不符時，合併前修正文件。

## 既有檔案變動清單

**既有測試檔**：無。三個 workspace 的測試檔與測試設定零修改。

**其他既有檔**：

| 檔案 | 改動 | 理由 |
|---|---|---|
| root `package.json` | `scripts` 新增 `"preflight": "node scripts/preflight.mjs"` 與 `"test:scripts": "node --test \"scripts/*.test.mjs\""` 兩行；其他欄位不動 | D1、D3。不加 `devDependencies`、不加 `"type"` |
| `README.md` | 「部署前手動檢查清單」插入一行說明與一個空行 | D12；使用者定案「保留手動清單，只補一行」 |
| `CLAUDE.md`（root） | 「常用指令」表新增兩列 | D12；使用者定案 |

## Risks / Trade-offs

- [Risk] P0 未合併就 apply，第 3、5 步在這台機器上本來就紅，預設路徑實跑無法通過 → Mitigation：tasks 1.1 先檢查 P0 已封存（`openspec/changes/archive/*-windows-test-compat/` 存在、root `.gitattributes` 存在、`hono-pickball/vitest.config.ts` 有 `testTimeout: 30_000`），不符即停。
- [Risk] wrangler 日後改變就緒訊息的文字 → Mitigation：等待逾時即判定失敗並印出「未在輸出中找到 `Ready on`」，不會誤判通過；修正 `parseReadyUrl` 與其測試即可。
- [Risk] OpenNext build 在這台機器上超過 15 分鐘 → Mitigation：逾時訊息寫明上限值；coordinator 合併前實跑時記錄實際耗時，必要時調整常數（tasks 6.5）。
- [Risk] Windows 上 Ctrl+C 讓 cmd.exe 顯示「終止批次工作 (Y/N)?」並等待輸入 → Mitigation：第 1～6 步繼承 stdin，使用者可直接回答；第二次 Ctrl+C 以 PID 結束目前的 process tree（D7）。這與手打 `pnpm` 時的行為相同。
- [Risk] E2E 重用了長時間運行的 dev server 而出現假失敗（README 第 6 步警告） → Mitigation：腳本不管理 dev server（Non-Goals）；`--full` 開始時印出一行提醒「請先停掉既有的 dev server（README 第 6 步警告）」。
- [Risk] 第 6 步後若有 dev server 仍在跑（Playwright 重用了既有 server），preview 的 build 可能與它的 `.next` 互相干擾 → Mitigation：同上的提醒；README 第 7 步沒有清 `.next`，腳本不自行加步驟。
- [Risk] 跑 `--full` 時同時有其他重負載，E2E 逾時數量增加而誤判 → Mitigation：tasks 6.5 規定 coordinator 在沒有其他重負載時執行；E2E 失敗依教訓 26 隔離重跑並對照 `main`。
- [Risk] `pnpm test` 不跑工具腳本測試，日後改腳本的人可能忘了跑 → Mitigation：root `CLAUDE.md` 的 `pnpm test:scripts` 一列註明；README 一致性測試會在 README 或腳本任一方修改時抓到漂移；是否串進 `pnpm test` 交 coordinator 裁決（Open Questions 第 4 點）。
- [Risk] 若日後有人新增名為 `flight` 的 root script，pnpm 在啟用 pre/post script 時可能把 `preflight` 當成它的前置 script → Mitigation：目前沒有 `flight`；記錄於此，命名衝突時改名。
- [Trade-off] 摘要的欄寬不保證對齊（中文全形字） → 可接受；測試只斷言內容。

## Migration Plan

不涉及部署、資料或設定遷移。產品程式碼零變動，部署順序不受影響。回滾：`git revert` 本 change 的 commit 即可，手動清單一直都在。

## Open Questions

> **coordinator 裁定（2026-12-10）**：第 5 點：`package.json` 新增兩行 script，runbook「整批完成判準」第 5 點已更正。第 4 點：不串接 `pnpm test`。第 1～3 點列入 runbook「後續候選」，本 change 不改 README 既有步驟。

需要 coordinator 裁決或知悉（皆不阻擋 apply；不得自行修改 README 既有步驟）：

1. **README 第 2 步的型別檢查範圍**：`pnpm -r exec tsc --noEmit` 不含 `hono-pickball/test/**` 與 `packages/pickball-core/test/**` 的型別（root `CLAUDE.md`「Hooks」與「常用指令」已載明）。清單因此不檢查這兩處測試檔的型別。preflight 照 README 執行，不自行加步驟；是否把第 2 步改為三個 workspace 的 `typecheck`，另案決定。
2. **README 第 72 行 curl 範例重複 `-o /dev/null`**：無害的筆誤，本 change 不改（使用者定案不動既有步驟）。preflight 的第 7 步取代了這段手動 curl。
3. **README「常用指令」表的 `pnpm test:e2e` 列**寫「5 個 browser project＋需登入的 `user-data` project」，實際 project 為 8 個（另有 `recording`、`i18n`，Context 第 12 列）。不在清單內，本 change 不改。
4. **root `pnpm test` 是否串接 `pnpm test:scripts`**：本 design 不串（D3）。串接的好處是一個指令涵蓋全部；代價是改變一個被 spec 定義為「workspace 彙總」的指令，且 pnpm 會把 `pnpm test` 後面的參數接到最後一段（`node --test`）而非 workspace 的 vitest。
5. **runbook「整批完成判準」第 5 點**寫「`git diff <起點> -- pnpm-lock.yaml '**/package.json'` 只有 P4 的 script 一行」，本 change 會新增**兩行**（`preflight`、`test:scripts`）。請 coordinator 擇一：更新 runbook 為兩行；或拿掉 `test:scripts`，改以 `node --test "scripts/*.test.mjs"` 直接執行（D3、spec「root 工具腳本的純邏輯以 node:test 測試且不新增相依」需同步修改）。

### apply 1.2 查證結果（2026-12-12，分支起點 `main@ae248eb4`）

與 design 假設全部相符，無需改寫 design 或 delta：

- ① `git diff 83dc8e67 HEAD --stat` 對 README、root `package.json`、`nextjs-pickball/package.json`、`playwright.config.ts` 無輸出；`CLAUDE.md` 多 13 行（P0 的「執行環境注意」，及後續合併的補述，屬預期）；`messages/*.json` 各 +7／−1（P3 新增的 5 個 key，`site.metaTitle` 未變）。
- ② README 第 58 行起為「部署前手動檢查清單」，程式碼區塊 7 行指令與 D9 表逐字相同，第 8 步在區塊之後，說明句為「本專案**不使用 CI**，以下八步在推送前手動跑過」。
- ③ root `package.json` 的 `scripts` 恰為 10 個（`dev`、`dev:web`、`dev:api`、`build`、`lint`、`typecheck`、`test`、`test:web`、`test:api`、`test:e2e`），無 `type`、`devDependencies`；`scripts/` 目錄不存在。
- ④ `CLAUDE.md` 第 88 行有 `pnpm test:e2e` 一列；`site.metaTitle` zh-TW 為「匹克球新手完全入門：規則與球拍選購一次搞懂」、en 為「Pickleball for Beginners: Rules and Paddle Buying Guide」，與 Context 第 10 列相同。
- ⑤ `.github`、`.husky` 皆不存在；`git config core.hooksPath` 無輸出。
- ⑥ `openspec validate preflight-script --strict` valid。
- 環境差異：apply 在 Linux 雲端容器進行，artifact 內 Windows 路徑、`netstat`／PowerShell 指令改用對應的 Linux 寫法（`ps`／`pgrep`、依 PID）；`scripts/preflight-process.mjs` 的 process tree 收尾須在 Linux 上也能運作（`detached` 與負 PID 的 process group）。若 design D6 只寫了 Windows 的 `taskkill`，於 5.1 一併處理並記入偏離。
- 執行方式：與 P3 相同，巢狀 leader 無 Agent 工具，由 coordinator 兼 leader 直接派 Implementer（sonnet）／Stage 1（sonnet）／Stage 2、Final（opus），皆 effort high。

### apply 偏離紀錄（2026-12-12，Stage 2 與 Final 審查後定稿）

實作與上文 D1、D5、D6、D7、D8 的下列差異，經 Stage 2（opus）實測、Final（opus）認可後採納；以本節為準。

- **(a) D7／Alternatives 第 3 點**：POSIX 上第 1～6 步**也以 `detached: true` 啟動**（自成 process group），Windows 維持 `detached: false`、不代送訊號。理由：第二次中斷要把整組收掉，否則孫程序變孤兒（審查實測 `sh -c 'sleep & sleep'`）。原否決理由（Windows 另開 console）只對 Windows 成立。
- **(b) 新增 `signalProcessTree` 與 500ms 去抖**：第一次 SIGINT 由 preflight 代送給目前步驟的 group 並等它結束；與第一次相隔不到 500ms 的 SIGINT 視為同一次（包裝程序可能再轉送一次）；之後的 SIGINT 才以 `stopProcessTree` 整組收掉。
- **(c) 新增 SIGTERM／SIGHUP**：不等目前步驟，直接 abort 並以 `stopProcessTree` 收尾，結束碼 143／129。理由：這類訊號來自外層，不會有第二次；preview 因 `detached` 脫離了終端機的 process group，不處理會在外層被 kill 時留下整組（審查實測）。
- **(d) D1 匯出清單**增加 `signalProcessTree`、`isConnectionRefused`（`stopProcessTree` 之外的埠釋放判定，納入 `cause.errors`）、`PREVIEW_READY_TIMEOUT_MS`；`preflight-lib.mjs` 的純邏輯匯入邊界不變。
- **(e) D5**：步驟子程序的環境為 `{ ...process.env, PLAYWRIGHT_HTML_OPEN: "never" }`（互動終端機下 E2E 失敗時 HTML report 會開啟並卡住 preflight）；仍不設 `CI`。每個步驟開始時印出 `子程序 PID`。
- **(f) D8 第 3 點**：首頁請求的逾時為 `AbortSignal.any([使用者中斷, AbortSignal.timeout(60_000)])`，Ctrl+C 時立即中止；spawn 的 `error` 事件納入 race，無法啟動時立即失敗而非等滿 15 分鐘。
- **(g) D6**：「保留最後約 4KB」改為逐行解析：只解析到最後一個換行，未結束的那一行保留上限 4096 字元，並以 `StringDecoder` 避免多位元組字元被切斷。
- **(h) `usageText()`** 的結束碼說明補 143、129。
- **Verify／Final 後不處理的項目**：`runSteps` 對 `now`／`onStepStart`／`onStepEnd` 拋錯不捕捉（`performance.now` 實際不會拋錯，風險低）；`formatDuration` 一分鐘以上取整數秒（捨去）與未滿一分鐘四捨五入的差異（spec 未規範）；第二次 SIGINT 的 `stopProcessTree` 未放入 `stops`（`sleep` 計時器會撐到輪詢結束，不會殘留）。
- **已知限制（記入風險）**：① 經 `pnpm preflight` 執行並按 Ctrl+C 時，外層 pnpm 10.17 會讓 `echo $?` 為 0，「以 130 結束」只有 `node scripts/preflight.mjs` 直接執行才看得到；② POSIX 上 Ctrl+Z、Ctrl+\ 只送到 preflight，步驟子程序（已自成 session）收不到，Ctrl+\ 會讓 preflight 直接死掉並留下孤兒；③ 外部以 SIGKILL 殺 preflight 所在 group 時，步驟 process tree 不會一起被殺，需依印出的 PID 以 `kill -- -<pid>` 清除；④ 在 Linux 容器上以 coordinator 的 Bash 工具跑 `--full` 須用背景執行並直接呼叫 `node scripts/preflight.mjs --full`，工具逾時時以 `kill -TERM` 而非 SIGKILL。

### Verify 處置紀錄

- **第 1 輪（2026-12-12，`--full` gate 前）**：CRITICAL 0／WARNING 0／SUGGESTION 3。tasks 7.4～7.6 為 gate、verify、封存（本就待做）；delta 五條 ADDED 皆有實作與測試，純邏輯 Scenario 由 19 個 it 覆蓋，進入點 Scenario 由 5.1／5.2／7.1 指令驗收；「完整模式結束後不留下 preview 程序」待 7.4 實跑。SUGGESTION：① design D1／D5／D6／D7／D8 與實作的差異已集中記於「apply 偏離紀錄」，不逐段改寫原文；② 「以 130 結束」經 `pnpm preflight` 包裝時外層為 0，記為已知限制；③ 第 10 項不處理（見偏離紀錄）。均不處理。
