# Test Plan: preflight-script

> **TDD 分層**（design D11）：
> - **真紅燈**：§2、§3、§4 的單元測試，各組先寫測試、在 shell 實際看到失敗再實作。
>   - §2（`scripts/preflight-steps.test.mjs`）：模組 `./preflight-lib.mjs` 尚不存在，預期 `ERR_MODULE_NOT_FOUND`、`# fail 1`。
>   - §3（`scripts/preflight-run.test.mjs`）、§4（`scripts/preflight-preview.test.mjs`）：`preflight-lib.mjs` 尚未提供被匯入的具名匯出，預期 `SyntaxError: … does not provide an export named …`、`# fail 1`。
>   - 前一組的測試檔照常全過。
> - **不適用 TDD**（以指令驗收）：`scripts/preflight.mjs`、`scripts/preflight-process.mjs`、root `package.json` 的兩行、README 與 root `CLAUDE.md`。
> - **SHALL NOT** 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈。
>
> **Tier 欄**：
> - `unit`：root `scripts/*.test.mjs` 的 `node:test` 測試（純邏輯，不碰子程序、網路、檔案系統；README 一致性測試在測試檔內讀 `README.md`）。
> - `integration`：以指令實際執行腳本、子程序或檢查檔案內容，不是新寫的測試。
> - `e2e`：本 change 不新增 E2E；`--full` 的實跑會執行既有的完整 E2E。
>
> **測試替身約定**（§3）：`execute` 以陣列預先排定每一步的回傳值（`{ ok: true, exitCode: 0 }`、`{ ok: false, exitCode: 1 }`、`{ ok: false, exitCode: null, interrupted: true }`），或在指定步驟拋出 `new Error("spawn pnpm ENOENT")`，並記錄被呼叫的步驟編號；`now` 以陣列依序回傳固定的毫秒數（例如 `[0, 12_300, 77_300, …]`）。不使用計時器、不 mock 模組。
>
> **執行方式**：
> - §2～§4 實作期間：`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && node --test scripts/<該組測試檔>`。
> - §5 之後：`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm test:scripts`（三個檔全跑）。
> - 表格內指令中的 `\|` 是 markdown 跳脫，實際執行時為 `|`。

## dev-workflow

### Requirement: pnpm preflight 依部署前檢查清單的順序執行檢查

測試檔：`scripts/preflight-steps.test.mjs`（§2）。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 未帶參數時為預設模式 | 預設只執行清單第 1～5 步 | `parsePreflightArgs([])` → `{ ok: true, full: false, help: false }` | golden path：預設模式是最常用的入口 | unit |
| 預設模式依序為清單第 1～5 步 | 預設只執行清單第 1～5 步 | `buildSteps({ full: false })` 的 `number` 為 `[1,2,3,4,5]`，`command` 依序為 `pnpm lint`、`pnpm -r exec tsc --noEmit`、`pnpm --filter ./nextjs-pickball test --run`、`pnpm --filter ./packages/pickball-core test --run`、`pnpm test:api --run`，`kind` 皆為 `"command"`，`name` 依序為 `ESLint`、`型別檢查`、`前端單元測試`、`核心套件單元測試`、`後端單元測試` | golden path：裁決 D5 的預設範圍 | unit |
| --full 開啟完整模式 | 帶 --full 時執行清單第 1～7 步 | `parsePreflightArgs(["--full"])` → `{ ok: true, full: true, help: false }` | golden path | unit |
| 完整模式依序為清單第 1～7 步且第 7 步為 preview | 帶 --full 時執行清單第 1～7 步 | `buildSteps({ full: true })` 的 `number` 為 `[1..7]`；前 5 步與預設模式相同；第 6 步 `command` 為 `pnpm test:e2e`、`kind` 為 `"command"`、`name` 為 `Playwright E2E`；第 7 步 `command` 為 `pnpm --filter ./nextjs-pickball preview`、`kind` 為 `"preview"`、`name` 為 `preview 整合驗證` | golden path：裁決 D5 的 `--full` 範圍 | unit |
| 步驟指令與 README 部署前手動檢查清單逐字一致 | 腳本的步驟與 README 清單逐字一致 | 測試以 `readFileSync(new URL("../README.md", import.meta.url), "utf8")` 讀 README → `extractChecklistCommands(readme)` 長度為 7，且其 `{ number, command }` 與 `buildSteps({ full: true })` 逐一 `deepStrictEqual` | regression guard 兼真紅燈：鎖住 README 與腳本不漂移，任一方單獨修改即紅 | unit |
| --help 與 -h 要求顯示用法 | --help 印出用法且不執行任何步驟 | `parsePreflightArgs(["--help"])` 與 `parsePreflightArgs(["-h"])` 皆 `ok: true`、`help: true`；`usageText()` 含 `--full`、`--help`、`-h` | edge case：避免使用者為了看說明而誤跑全套 | unit |
| 未知選項或多餘參數回傳錯誤 | 未知參數不執行任何步驟 | `parsePreflightArgs(["--bogus"])`、`parsePreflightArgs(["--ful"])`、`parsePreflightArgs(["lint"])` 皆 `ok: false`，`message` 為非空字串且含該參數字樣 | edge case：打錯字不得默默跑成預設模式（design D2） | unit |
| 指令驗收：`--help` 的實際行為 | --help 印出用法且不執行任何步驟 | `pnpm preflight --help` → 輸出含 `--full`，沒有任何「第 1 步」開始的字樣，`echo $?` 為 `0` | 不適用 TDD（進入點），驗證 pnpm 會把 `--help` 傳給腳本 | integration |
| 指令驗收：未知參數的實際行為 | 未知參數不執行任何步驟 | `pnpm preflight --bogus` → 輸出含錯誤與用法，沒有任何步驟開始的字樣，`echo $?` 為 `2` | 不適用 TDD（進入點） | integration |

### Requirement: pnpm preflight 第一個失敗即停止並印出摘要

測試檔：`scripts/preflight-run.test.mjs`（§3）。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 全部通過時每步記錄耗時且結束碼為 0 | 全部通過時以 0 結束 | 5 步皆回 `{ ok: true, exitCode: 0 }`，`now` 依序回 `0, 12_300, 77_300, …` → 5 筆 `status: "passed"`，`durationMs` 為相鄰兩次 `now()` 之差；`totalMs` 為最後減最初；`onStepStart`、`onStepEnd` 各被呼叫 5 次；`exitCodeOf(results)` 為 `0` | golden path | unit |
| 第一個失敗即停止，其後步驟記為未執行 | 第一個失敗即停止 | 第 3 步回 `{ ok: false, exitCode: 1 }` → `execute` 只被呼叫第 1、2、3 步；結果依序為 `passed, passed, failed, skipped, skipped`，`skipped` 的 `durationMs` 為 `null`；第 3 步 `exitCode` 為 `1`；`exitCodeOf` 為 `1` | golden path：fail-fast 是本 change 的核心 | unit |
| 執行器拋錯時該步記為失敗並停止 | 無法啟動的步驟記為失敗 | 第 2 步 `execute` 拋 `Error("spawn pnpm ENOENT")` → 第 2 步 `status: "failed"`、`detail` 含 `spawn pnpm ENOENT`；第 3 步起 `skipped` 且不被呼叫；`runSteps` 本身不拋錯；`exitCodeOf` 為 `1` | edge case：pnpm 不在 PATH 時要有清楚的結果，而不是未處理的例外 | unit |
| 中斷時停止並以 130 結束 | 以 Ctrl+C 中斷時以 130 結束 | 第 2 步回 `{ ok: false, exitCode: null, interrupted: true }` → 第 2 步 `status: "interrupted"`，其後 `skipped` 且不被呼叫；`exitCodeOf` 為 `130` | edge case：中斷與失敗要分得開 | unit |
| 摘要列出各步狀態與耗時、失敗步驟與總耗時 | 摘要列出各步狀態、耗時與總耗時 | 以「第 3 步失敗」的結果呼叫 `formatSummary` → 字串含 `1. ESLint`、`通過`、`12.3s`、`3. 前端單元測試`、`失敗`、`結束碼 1`、`4. 核心套件單元測試`、`未執行`、`結果：第 3 步「前端單元測試」失敗`、`總耗時 `＋`formatDuration(totalMs)`；以全部通過的 5 步結果呼叫 → 含 `結果：全部通過（第 1～5 步）`；以中斷結果呼叫 → 含 `被中斷` 與 `中斷` | golden path：摘要是使用者唯一要看的輸出 | unit |
| 耗時未滿一分鐘顯示秒數，一分鐘以上顯示分與秒 | 摘要列出各步狀態、耗時與總耗時 | `formatDuration(0)` → `0.0s`；`12_340` → `12.3s`；`59_949` → `59.9s`；`60_000` → `1m 00s`；`245_000` → `4m 05s` | edge case：分界值 | unit |
| 指令驗收：實際子程序的非 0 結束碼 | 子程序的非 0 結束碼判定為失敗 | `node --input-type=module -e "const m = await import('./scripts/preflight-process.mjs'); console.log(JSON.stringify(await m.runCommand('exit 3')))"` → 輸出含 `"ok":false` 與 `"exitCode":3`；同法執行 `exit 0` → `"ok":true`、`"exitCode":0` | 不適用 TDD（spawn）；驗證 cmd.exe 會傳回結束碼 | integration |
| 指令驗收：預設模式實跑 | 預設模式在開發機上實跑通過 | 沒有其他重負載時，`pnpm preflight` → 五步依序開始與通過，摘要五步皆「通過」並列出各步耗時與總耗時，`echo $?` 為 `0`；各步的檔數／測試數與 P0 合併後的基線相同 | 不適用 TDD；leader 於 6.1 執行一次 | integration |

### Requirement: pnpm preflight 的 preview 步驟確認兩語系首頁屬於本專案

測試檔：`scripts/preflight-preview.test.mjs`（§4）。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 從 preview 輸出取出 Ready on 網址並忽略色碼 | 從 preview 輸出取得實際網址 | `parseReadyUrl("[wrangler:info] Ready on http://localhost:8788\n")` → `http://localhost:8788`；夾帶 ANSI 色碼（如 `"\u001b[32m[wrangler:info]\u001b[39m Ready on \u001b[1mhttp://localhost:8787\u001b[22m"`）→ `http://localhost:8787`；`Ready on http://127.0.0.1:8796` 前後還有其他行 → `http://127.0.0.1:8796` | golden path：網址來源只能是自己啟動的程序（教訓 31） | unit |
| 輸出沒有 Ready on 時回傳 null | 從 preview 輸出取得實際網址 | `parseReadyUrl("⎔ Starting local server...")` 與 `parseReadyUrl("")` → `null` | edge case：未就緒時不得猜埠號 | unit |
| 200 且含該語系網站標題時通過 | 200 且含該語系網站標題時通過 | `checkPreviewResponse({ path: "/", status: 200, body: "<title>匹克球新手完全入門：規則與球拍選購一次搞懂</title>", expectedTitle: "匹克球新手完全入門：規則與球拍選購一次搞懂" })` → `{ ok: true }`；`/en` 以英文標題同理 | golden path | unit |
| 網站標題以 HTML 跳脫後比對 | 200 且含該語系網站標題時通過 | `expectedTitle` 為 `Rock & "Roll" <Guide> it's`，本文含 `Rock &amp; &quot;Roll&quot; &lt;Guide&gt; it&#x27;s` → `ok: true`；本文只含未跳脫的原字串 → `ok: false` | edge case：日後標題含特殊字元時不誤判 | unit |
| 200 但不含該語系網站標題時判定不是本專案 | 本文不含本專案標題時判定失敗 | `status: 200`、本文為 `<title>family-location mock</title>` → `ok: false`，`reason` 含路徑與「不含本專案標題」字樣；本文含英文標題但 `expectedTitle` 為中文標題 → `ok: false` | regression guard：教訓 31 的誤判情境 | unit |
| 非 200 時失敗並附狀態碼 | 非 200 時判定失敗 | `status: 307`、`404`、`500`（本文即使含標題）→ `ok: false`，`reason` 含路徑與該狀態碼 | edge case：不跟隨轉址，3xx 也算失敗 | unit |
| 指令驗收：`--full` 實跑後無殘留 | 完整模式結束後不留下 preview 程序 | coordinator 於合併前執行 `pnpm preflight --full` → 第 7 步印出 `preview PID <pid>`、`Ready on <網址>`，`/` 與 `/en` 皆通過；結束後 `netstat -ano \| findstr :<埠>` 沒有 LISTENING，PowerShell `Get-Process -Id <pid>` 找不到該 process；記錄第 7 步耗時 | 不適用 TDD（spawn、HTTP、process tree）；只能實跑驗證 | integration |

### Requirement: root 工具腳本的純邏輯以 node:test 測試且不新增相依

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 指令驗收：`pnpm test:scripts` | pnpm test:scripts 執行全部工具腳本測試 | `pnpm test:scripts` → 輸出含三個測試檔的 it，`# fail 0`，`echo $?` 為 `0`（propose 預估 19 個 it） | 不適用 TDD（root script） | integration |
| 指令驗收：純邏輯模組的匯入邊界 | 純邏輯模組不碰子程序、網路、檔案與訊號 | `git grep -n -E "node:child_process\|node:fs\|fetch\(\|process\.(on\|once\|exit\|kill\|stdout\|stderr)" -- scripts/preflight-lib.mjs` → 無輸出 | regression guard：防止純邏輯被混入副作用而失去可測性 | integration |
| 指令驗收：相依不變 | 不新增相依 | `git diff main -- pnpm-lock.yaml pnpm-workspace.yaml nextjs-pickball/package.json hono-pickball/package.json packages/pickball-core/package.json` → 無輸出；`git diff main -- package.json` 只有 `scripts` 內新增 `preflight`、`test:scripts` 兩行 | regression guard：使用者硬規則「不得新增相依」 | integration |

### Requirement: 部署前手動檢查清單保留並記載與 pnpm preflight 的對應

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 指令驗收：README 只新增一行 | README 保留八步並說明腳本對應 | `git diff main -- README.md` 只有 2 行 `+`（design D12 的說明文字與一個空行），沒有 `-` 行；新增行含 `pnpm preflight` 與 `--full`；`pnpm test:scripts` 中「步驟指令與 README 部署前手動檢查清單逐字一致」仍通過 | 不適用 TDD（文件） | integration |
| 指令驗收：CLAUDE.md 兩列 | root CLAUDE.md 常用指令表列出新指令 | `git diff main -- CLAUDE.md` 只有 2 行 `+`、沒有 `-` 行，為 design D12 的 `pnpm preflight` 與 `pnpm test:scripts` 兩列，位於 `pnpm test:e2e` 那一列之後 | 不適用 TDD（文件） | integration |
| 指令驗收：沒有自動觸發 | 沒有新增 CI 設定或自動觸發的 hook | `ls -d .github .husky` 皆不存在；`git config core.hooksPath` 無輸出；`node -p "Object.keys(require('./package.json').scripts).join(',')"` 恰為既有 10 個加 `preflight`、`test:scripts` | regression guard：「不使用 CI」既定決策 | integration |

### 指令驗收（實作期間，不跑 E2E、不跑 preview）

| 項目 | 指令 | 預期 |
|---|---|---|
| 工具腳本測試 | `pnpm test:scripts` | `# fail 0` |
| 範圍 | `git diff main --stat` | 只有 `scripts/` 下 6 個新檔、`package.json`、`README.md`、`CLAUDE.md` 與本 change 的 openspec 目錄 |
| 產品零變動 | `git diff main --stat -- nextjs-pickball hono-pickball packages` | 無輸出 |
| 禁改路徑 | `git diff main -- openspec/specs openspec/schemas docs session-ops-runbook-p1-p7.md pnpm-lock.yaml pnpm-workspace.yaml AGENTS.md .claude` | 無輸出 |
| 換行 | `git ls-files --eol -- scripts package.json README.md CLAUDE.md` | 全為 `i/lf w/lf` |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（依本專案慣例，it 名稱以繁體中文描述行為；指令驗收列以「指令驗收：…」標示）
