# Design: windows-test-compat

## Context

本機開發環境已換成 Windows 10（Git Bash 與 PowerShell，CPU 為 i5-8300H 四核），見 `session-ops-runbook-p1-p7.md` 裁決 D6、教訓 33～36。

這台機器上與產品程式無關的失敗：量起點基線時有前端路徑分隔符（第 1～2 列）、後端逾時（第 3～6 列）、換行（第 7～9 列）三類；apply 期間又量到核心套件逾時（第 11 列）與後端測試偶發 `bad port`（第 12 列，環境偶發，只記載、不改程式）；5.8 gate 又遇到 E2E globalSetup 的子程序在 Windows 上無法啟動（第 13 列）；修好後 5.8 gate 的全瀏覽器實跑，另量到四項與本 change 的改動無關的 E2E 現象（第 14～17 列，只記入文件，D11）。下表數字的來源：
- 第 1～3 列與第 7 列：coordinator 2026-12-10 在 `main@3ce367f0` 的實測（runbook「起點基線」）。
- 第 4～6 列、第 8～10 列：propose 撰寫時在 `main@37405824` 的實測。
- 第 11 列：leader 在 apply 1.1（2026-12-10，`change/windows-test-compat@ff6ef06b`）的實測；當時另一個專案的算圖使 CPU 負載為 100%。
- 第 12 列：leader 在 apply 5.3 的實測與 coordinator 的查證（2026-12-10）。
- 第 13 列：coordinator 5.8 gate 的實跑與 leader 的查證（2026-12-10）。
- 第 14～17 列：coordinator 5.8 gate 的實跑與查證（2026-12-10，HEAD `164a172f`；i5-8300H 四核八緒、16GB，外部負載已結束；`@playwright/test` 1.60.0；dev server 由 coordinator 清 `.next` 後手動啟動並預熱）。

`3ce367f0..37405824` 只動了 `openspec/changes/scoreboard-wake-lock/` 與 runbook，三個 workspace 都沒有改動。

| # | 項目 | 現況 |
|---|---|---|
| 1 | 前端路徑分隔符 | 在 `nextjs-pickball/components/guide/client-data-imports.test.ts` 中：<br>• 第 13 行 `listSourceFiles` 以 `join(directory, entry.name)` 組出掃描檔路徑。<br>• 第 42 行 `toProjectPath` 以 `relative(process.cwd(), resolve(...))` 換算相對路徑匯入。<br>在 Windows 上兩者都以 `\` 分隔。結果第 109～112 行的 `toEqual` 失敗：期望 `"file": "components/guide/TocBar.tsx"`，實得 `"file": "components\\guide\\TocBar.tsx"`。<br>propose 時單檔實測輸出為 `AssertionError: expected [ { …(2) }, { …(2) } ] to deeply equal [ { …(2) }, { …(2) } ]`，`Tests 1 failed (1)`。<br>前端其餘 258 檔／1619 測試全過（LF 取出後）。 |
| 2 | 第 1 列的潛在漏判 | 第 53 行以 `projectPath.startsWith("data/guide/")` 判定違規。在 Windows 上，相對路徑匯入換算後是 `data\guide\…`，不會被判定為違規。<br>目前 `components/guide`、`components/tour` 沒有以相對路徑匯入 `data/guide` 的檔案（`grep` 無命中），所以這個問題沒有顯現，但守門在 Windows 上會漏判。 |
| 3 | 後端逾時 | 機器閒置、單獨跑 `pnpm test:api --run --reporter=verbose`：29 檔／244 測試，3 failed，全在 `hono-pickball/test/expected-user-guard.test.ts`，耗時 5327／5088／5027 ms，超過 vitest 預設 5000 ms。<br>超過 3 秒的 it 有 6 個；超過 2 秒的有 22 個，分布在 `local-import`、`local-import-append`、`matchmaker-players`、`matchmaker-round`、`matchmaker-slots`、`version-floor`、`matchmaker-score-error-code`。<br>機器有其他負載時，逾時擴散到 `local-import.test.ts`、`matchmaker-slots.test.ts`，曾量到一次 6 failed。<br>整套 Duration 364 秒。 |
| 4 | 後端設定 | `hono-pickball/vitest.config.ts` 第 37～41 行的 `test` 只有 `include` 與 `setupFiles`，沒有 `testTimeout`、`hookTimeout`。<br>`hono-pickball/test/` 沒有任何 `beforeAll`、`beforeEach`、`afterAll`、`afterEach`（`grep` 無命中），也沒有 `vi.setConfig` 或 it 的逾時參數。 |
| 5 | 慢 it 的形狀 | `expected-user-guard.test.ts` 第 195、220 行的 it，在單一 it 內以雙層 `for` 逐條路由、逐種錯誤值發請求並驗證資料不變。這是刻意的「每條路由都要守住」寫法，不是個別請求慢。 |
| 6 | vitest 內部行為 | 版本：`hono-pickball` 為 vitest 4.1.8、`@cloudflare/vitest-pool-workers` 0.16.13。<br>• 預設值：`node_modules/vitest/dist/chunks/coverage.*.js` 為 `testTimeout ??= 5e3`、`hookTimeout ??= 1e4`。<br>• setupFiles：`@vitest/runner` 4.1.8 的 `runSetupFiles` 以 `runner.importFile(fsPath, "setup")` 匯入，沒有包逾時。<br>• pool：`@cloudflare/vitest-pool-workers` 的 `dist` 內沒有任何 `testTimeout`／`hookTimeout` 字樣，不覆寫 vitest 的設定。<br>• 第 3 列的失敗正是預設的 5000 ms 被套用，可知設定值會傳進 workerd 內的 runner。 |
| 7 | 換行 | 系統層 `core.autocrlf=true` 來自 Git for Windows 的安裝預設 `C:/Program Files/Git/etc/gitconfig`；git 會把這個設定列為 system scope，而不是使用者的 global scope。<br>repo 內沒有 `.gitattributes`。以這個設定取出時有 1917 個檔案是 CRLF，讀原始碼的守門測試因此失敗：實測 `nextjs-pickball/components/scoreboard/TeamPanel.contract.test.ts` 剝註解的 regex 遇到 `\r\n` 失效。<br>目前只靠本機 repo 設定（`.git/config` 的 `core.autocrlf=false`、`core.eol=lf`）再重新取出來繞過。<br>以 grep 搜尋 `*.test.ts(x)` 中的 `readFileSync` 與 `?raw`，前端與核心共 17 個測試檔讀取原始碼、樣式或翻譯檔（後端 0 個）。 |
| 8 | index 與工作樹 | `git ls-files --eol`：1927 筆 `i/lf w/lf`、7 筆 `i/none w/none`（`hono-pickball/README.md`、`nextjs-pickball/.node-version`、`nextjs-pickball/public/` 下 5 個 svg，皆沒有換行字元）、7 筆 `i/ w/none`（`.claude/skills/` 下 7 個 symlink，mode 120000，本機 `core.symlinks=false`）。<br>**沒有 `i/crlf`、`i/mixed`、`i/-text`**。 |
| 9 | 副檔名盤點 | `git ls-files` 共 1941 筆：md 1078、ts 465、tsx 244、yaml 100、json 21、svg 6、sql 5、node-version 3、gitignore 3、snap 2、mjs 2、jsonc 2、sh 1、example 1、css 1，另有 7 個無副檔名的 symlink。<br>**repo 內沒有任何二進位檔**（沒有 png、jpg、ico、woff 等）。 |
| 10 | 其他 Windows 事實 | 在 repo 外的 cwd 執行 `pnpm --dir …`，corepack 會換成 pnpm 12.9.1，並以 `ERR_PNPM_BAD_PM_VERSION` 失敗（runbook 教訓 34）。 |
| 11 | 核心套件逾時 | 外部負載 100%（`Win32_Processor` LoadPercentage 100）時執行 `pnpm --filter ./packages/pickball-core test --run`：13 檔／36 測試，1 failed。<br>失敗的是 `test/module-boundary.test.ts` 的 it「每個核心模組可在沒有瀏覽器全域的 node 環境載入」，耗時 9615 ms，訊息為 `Error: Test timed out in 5000ms.`；整套 Duration 19.80s。<br>該 it 在單一 it 內以 `for` 逐一動態匯入 `CORE_MODULES` 的全部模組。<br>**閒置時原本通過**：runbook 起點基線（較低負載）為 13／36 全過。<br>`packages/pickball-core/vitest.config.ts` 的 `test` 只有 `environment: "node"` 與 `include`，沒有逾時設定；vitest 4.1.8。`packages/pickball-core/test/` 沒有任何 hook、`vi.setConfig` 或 it 的逾時參數（`git grep` 無命中）。該設定檔不在任何 tsconfig 的 include 內。 |
| 12 | 後端測試偶發 `bad port` | apply 5.3 第二次全套（2026-12-10，外部負載 100%）exit 1：`Test Files 28 passed (28)`、`Tests 242 passed (242)`、`Errors 1 error`；原文 `Error: [vitest-pool]: Failed to start cloudflare-pool worker for test files …/hono-pickball/test/auth-google.test.ts.`，`Caused by: TypeError: fetch failed`，`Caused by: Error: bad port`。該檔整檔沒跑（少 1 檔／2 測試），已執行的 242 個 it 全過，不是逾時。<br>coordinator 查證：`netsh int ipv4 show dynamicport tcp` 為 Start Port 1024、Number of Ports 13977（1024～15000），不是 Windows 預設的 49152～65535；`undici@7.24.8` 的 `lib/web/fetch/constants.js` `badPorts`（Fetch 規範的封鎖埠清單）有多個落在此範圍（1719、1720、1723、2049、3659、4045、4190、5060、5061、6000、6566、6665～6669、6679、6697、10080），`lib/web/fetch/index.js:549` 遇到這類埠回 `makeNetworkError('bad port')`。<br>作業系統分配給 workerd 的隨機埠落在該清單時，pool 的 `fetch` 會被拒絕。單次機率約 19／13977，但一次全套要啟動幾十個 worker，偶爾會中。與逾時設定及本 change 的改動無關。 |
| 13 | E2E globalSetup 的子程序 | coordinator 2026-12-10 19:23 在 `4d99aa5c` 執行 5.8 gate 第一段 `PLAYWRIGHT_HTML_OPEN=never pnpm --filter ./nextjs-pickball exec playwright test --project=chromium --reporter=line`：19 秒後 exit 1，0 個測試執行。`globalSetup` → `ensureTestAccountSeeded()`（`tests/e2e/helpers/test-account.ts:65`）的 `db:migrate:local` 成功、`db:seed:local` 失敗：`Command failed: pnpm --dir …\hono-pickball db:seed:local`，內層 `hono-pickball/scripts/seed-test-account.ts:60` 的 `execFileSync("pnpm", …)` 報 `Error: spawnSync pnpm ENOENT`。<br>leader 查證：① PATH 上的 pnpm 有 fnm 的 `pnpm`／`pnpm.CMD` 與 `C:\Program Files\Volta\pnpm.cmd`／`pnpm.exe`；Windows 上不經 shell 的 `execFileSync` 只找 `.exe`／`.com`，外層因此用到 Volta 的 `pnpm.exe`。② 經它啟動的子程序內，PATH 已不含 `C:\Program Files\Volta`（Volta 的 shim 會把自身目錄移除），再呼叫 `execFileSync("pnpm")` 為 `ENOENT`。③ 把含 volta 的目錄從 PATH 移除後，外層 `execFileSync("pnpm")` 同樣 `ENOENT`。④ `process.env.npm_execpath` 在直接 `node`、`pnpm --filter … exec`、`pnpm --dir … exec` 下皆為 `undefined`。⑤ 同型呼叫共三處：上述兩處與 `nextjs-pickball/tests/e2e/helpers/user-data.ts:29`（`pnpm --dir <hono> exec wrangler d1 execute … --command <SQL>`）。 |
| 14 | E2E 預設 workers | Playwright 預設 workers 為邏輯核心數的一半（本機 4；`playwright.config.ts` 的 `workers` 在非 CI 時為 `undefined`，只有 `user-data` project 設 1）。gate 第一階段以預設 workers 執行（排除「全站 404 頁」）：firefox 87 passed／13 skipped／96 failed（24m44s；`page.goto: Test timeout of 30000ms exceeded` 70 筆、`beforeEach` hook 逾時 53 筆等，分散在 16 個 spec 檔，dev server log 同期首頁回應 10～13 秒；另有 1 筆是 Firefox 的「localhost has been classified as a bounce tracker」console warning 使 `matchmaker-history.spec.ts:600` 的斷言失敗）、mobile-chrome 189／3／4（`route-view-transition.spec.ts:28`、`:38`、`:79`、`scoreboard-binding.spec.ts:700`，`toHaveURL` 5 秒逾時）、recording 10／0／2（`i18n-scoreboard-recording.spec.ts:56`、`scoreboard-recording.spec.ts:116`，`locator.click` 30 秒逾時）；chromium 196／0／0。<br>重跑：mobile-chrome 那 4 個 `--workers=1` 4 passed；recording 那 2 個 `--workers=1` 2 passed，整段預設 workers 仍 10／2（可重現），整段 `--workers=2` 12 passed；firefox 整段 `--workers=2`（dev server 先清 `.next` 重啟並預熱）183 passed／13 skipped／0 failed，12m00s。 |
| 15 | Windows 版 WebKit 的 renderer crash | webkit（178／13／5）與 mobile-safari（178／13／5）失敗的是同一組 5 個測試，皆為點擊連結或按鈕後 `expect(page).toHaveURL(...)` 5 秒逾時：`tests/e2e/specs/match-stage.spec.ts:168`「從首頁點擊 Navbar 的對戰分配連結進入對戰頁」、`route-view-transition.spec.ts:38`「跳過按鈕回到首頁播放返回過場」、`:49`「ClosingStage 返回按鈕回到首頁播放返回過場」、`:79`「導覽列的計分板與首頁連結播放對應方向的過場」、`tour.spec.ts:78`「Skip 按鈕導向 /#court」。`--workers=1` 重跑：webkit 5 failed；mobile-safari 4 failed／1 passed（`tour.spec.ts:78` 這次通過）。mobile-safari 結尾另有 `worker-0 process did not exit within 300000ms after stop, force-killed it`。<br>coordinator 以獨立的 Playwright 腳本查證（不經測試框架）：在首頁點導覽列「對戰分配」連結後約 0.3～0.8 秒觸發 `page.on("crash")`，之後 `page.evaluate` 回 `Target crashed`；五種設定中四種 crash，屬機率性，但在測試條件下幾乎必現；同一腳本用 chromium 不 crash；`document.startViewTransition` 在該 WebKit 存在且可完成。結論：Playwright 1.60.0 附的 Windows 版 WebKit（UA `Version/26.4 Safari/605.1.15`）在 client 端換頁（`experimental.viewTransition` 的換頁過場）時 renderer crash，不是產品錯誤，macOS 上這些測試照常通過。 |
| 16 | `next dev` 在回應不存在的網址後失控 | 只要請求一次不存在的網址（編譯 `app/global-not-found.tsx`，`next.config.ts` 的 `experimental.globalNotFound`），`next dev` 即使沒有請求也持續佔用約一半以上的 CPU（量到 50～80%），記憶體每分鐘約增 0.3 GB，並每秒重寫同一個 `.next/dev/static/chunks/*global-not-found*` chunk（內容相同）；只請求正常路由時閒置 CPU 為 0%。之後的測試會因此逾時（coordinator 第一次 chromium 整段在此狀態下 188 passed／10 failed）。強制結束後的 `.next` 快取可能損壞（巢狀路由回 404），重啟前要清 `.next`。`main` 上既有；是否只發生在 Windows 尚未驗證。<br>gate 因此把請求不存在網址的測試排到最後（第二階段）：`i18n` 排除 404 相關的 81 個 passed；`i18n` 的 404 相關 8 個 passed；五個瀏覽器 project 的「全站 404 頁」10 個 passed；後兩段跑完時 dev server CPU 分別為 53%、50%。 |
| 17 | globalSetup 的 seed 偶發 `fetch failed` | 一次 globalSetup 的 `wrangler d1 execute DB --local …` 以 `fetch failed`（wrangler 訊息「A fetch request failed, likely due to a connectivity issue」）結束，0 個測試執行；重跑即過。約 20 次 globalSetup 中出現 1 次。成因未查證：可能與第 12 列的 `bad port` 同源，但 wrangler log 沒有印出埠號，不能斷定。 |

約束：
- 只改測試、測試設定、repo 設定檔與文件，不動產品程式（D10 另改後端工具腳本 `hono-pickball/scripts/seed-test-account.ts`，不屬 `src/**`）。
- 實作期間不跑 E2E（使用者指示）；唯一例外是 coordinator 為 D10 授權的兩個冒煙（tasks 4b.6）。
- 重負載指令一次只跑一個、前景執行（runbook D6）。
- 不用 git worktree 實作，在主 repo 的 `change/windows-test-compat` 分支進行。

## Goals

- 在這台 Windows 機器上（LF 取出、本 repo 沒有其他重負載指令同時執行）：
  - 前端 259 檔／1620 測試全過。
  - 後端 29／244 **連跑兩次**皆全過（pool 啟動失敗使測試檔整檔未執行的那一次不計入，見 D9）。
  - 核心 13／36 全過（含外部負載下）。
- 新的 Windows clone 不必改任何 git 設定，就以 LF 取出。
- 修法不改變 macOS／Linux 上的行為：
  - 路徑正規化在 POSIX 上是 no-op。
  - 30 秒上限只影響「真的卡住時多久才失敗」。
  - `.gitattributes` 對 index 是 no-op。
- E2E 的 globalSetup 與 `clearTestAccountUserData()` 在 Windows（不論 PATH 上有沒有 `pnpm.exe`）與 macOS 上都能啟動子程序（D10）。
- 把這些 Windows 注意事項寫進 `CLAUDE.md`，避免下一個 agent 再踩一次；5.8 gate 得到的 E2E 注意事項一併寫入（D11）。

## Non-Goals

- 不改產品程式碼、`playwright.config.ts`、前端的 vitest 設定、相依。核心套件的 vitest 設定只加 `testTimeout`（D3b）。
- 不新增或刪除任何測試，不改 test／it 名稱。
- 不讓讀原始碼的測試各自容忍 CRLF（D5）。
- 不處理只在失敗訊息中出現 `\` 的測試（D2 排除項）。
- 不追查後端 it 慢的根因，也不最佳化 workerd 測試速度。
- 不修 Windows 版 WebKit 的 10 個已知失敗，不追查 `next dev` 在回應不存在網址後失控的成因，不以設定檔調整 Playwright 的 workers（D11）。
- 不處理 pnpm 跑在 Node 24 的問題（runbook 教訓 35，列為後續候選）。
- 不跑 preview：產品與建置設定零變動。
- 不在實作期間跑 E2E；Windows 上的 E2E 基線由合併前 gate 建立。D10 的兩個冒煙是 coordinator 授權的例外。
- 不改 `hono-pickball/package.json` 的 `db:migrate:local`／`db:seed:local`，也不改 `playwright.config.ts` 的 `webServer.command`（交給 shell 的固定字串，不含資料，在 Windows 可執行）。
- 不為「helper 的參數與 `package.json` script 一致」新增守門測試（理由見 D10）。

## Decisions

### Decision D1: client-data-imports 在「產生路徑處」正規化為 `/`

**Choice**：在 `client-data-imports.test.ts`：
1. `node:path` 的匯入加上 `sep`。
2. 新增檔內小函式 `toPosixPath(filePath: string): string`，內容為 `filePath.split(sep).join("/")`，附一行繁體中文註解說明「Windows 的 `node:path` 以 `\` 分隔，比對與前綴判定一律用 `/`」。
3. 兩處套用：
   - 第 13 行：`const relativePath = toPosixPath(join(directory, entry.name));`
   - 第 42 行：`return toPosixPath(relative(process.cwd(), resolve(dirname(resolve(process.cwd(), fromFile)), specifier)));`

期望值（第 110～111 行的字面量）、it 名稱、掃描範圍、斷言一律不動。

**Rationale**：
- 在產生處正規化，`violations` 的 `file` 欄與 `toProjectPath` 的前綴判定一次修好。這同時修掉 Context 第 2 列的漏判。
- `resolve(process.cwd(), "components/guide/x.tsx")` 在 Windows 接受 `/`，遞迴讀目錄不受影響。
- 在 POSIX 上 `sep` 為 `/`，函式是 no-op，macOS 行為不變。
- 寫法沿用 repo 既有的兩個先例：
  - `nextjs-pickball/i18n/hardcodedHan.test.ts` 第 114 行：`relative(REPO_ROOT, file).split(sep).join("/")`
  - `nextjs-pickball/components/quiz/question-bank-imports.test.ts` 第 43 行：`target.split("\\").join("/")`

  選 `sep` 版本，是因為它在 POSIX 上不會誤改檔名中的 `\`。

**Alternatives considered**：
- 把期望值改成 `join("components", "guide", "TocBar.tsx")`：期望值變得難讀，而且 `toProjectPath` 的 `startsWith("data/guide/")` 在 Windows 上仍會漏判相對路徑匯入。
- 改用 `path.posix.join` 組掃描路徑：第 42 行的 `relative`／`resolve` 仍需用平台版本處理 `process.cwd()` 的磁碟代號，最後一樣要正規化，等於兩種寫法並存。
- 用 `replaceAll("\\", "/")`：POSIX 上合法的檔名可以含 `\`，會被誤改；repo 內已有 `sep` 寫法。
- 抽成共用 helper（例如 `tests/helpers/posix-path.ts`）：目前只有本檔需要修正（D2），另外兩個先例已各自寫好。為一處用途新增共用模組不划算，也會擴大改動範圍。

### Decision D2: 盤點其他以 `node:path` 產生路徑的測試，結論為只有 D1 一處有風險

**方法**：在三個 workspace 以 `Grep` 搜尋 `from "node:path"`、`from "path"`、`fileURLToPath`、`import.meta.(url|dirname)`、`readdirSync`，再逐檔人工檢視「路徑字串之後被拿去做什麼」。

`hono-pickball/test/**` 沒有任何 `node:fs`／`node:path` 匯入；workerd 中也不讀原始碼。

| 處置 | 檔案（相對各 workspace） | 路徑用途與判斷 |
|---|---|---|
| **列入（D1）** | `nextjs-pickball/components/guide/client-data-imports.test.ts` | `join`／`relative` 的結果與字面量做 `toEqual`，並做 `startsWith("data/guide/")` 判定 → **已在 Windows 失敗，另有潛在漏判** |
| 已正規化 | `nextjs-pickball/components/quiz/question-bank-imports.test.ts` | 第 43 行 `split("\\").join("/")` 後才做前綴判定；第 60 行的 `displayName` 只進失敗訊息 |
| 已正規化 | `nextjs-pickball/i18n/hardcodedHan.test.ts` | 第 114 行 `split(sep).join("/")` 後才與允許清單比對；第 98 行 `split(sep).pop()` 只取檔名；第 16 行 `WORKSPACE_NAME` 為單一路徑段 `nextjs-pickball`，不含分隔符 |
| 排除（只在失敗訊息） | `nextjs-pickball/app/emojiFree.test.ts` | 第 107 行 `relative(...)` 只組成 `hits` 字串，斷言為 `toEqual([])`；只有在失敗時才看得到 `\` |
| 排除（只在失敗訊息） | `nextjs-pickball/data/guide/priceStars.test.ts` | `offenders` 為 `join` 結果，斷言為 `toEqual([])` |
| 排除（只在失敗訊息） | `nextjs-pickball/lib/scoreboard/recording/network-free.test.ts` | `SCAN_DIRS` 下的檔以 `join(dir, name)` 組出，只用來讀檔與組 `hits`；`arrayContaining(SCAN_FILES)` 比對的是原樣推入的 `SCAN_FILES` 字面量，不受分隔符影響 |
| 排除（自行以 `/` 組路徑） | `packages/pickball-core/test/module-boundary.test.ts` | 模組清單以 `` `${prefix}/${entry.name}` `` 手動組出，`path.join` 只用於 `readdirSync` |
| 排除（只用於讀檔） | `nextjs-pickball/app/globals.print.test.ts`、`components/matchmaker/MatchmakerTabs.en.test.tsx`、`components/matchmaker/local-import-view.imports.test.ts`、`components/scoreboard/TeamPanel.contract.test.ts`、`data/guide/bilingual.test.ts`、`data/guide/skillLevels.en.test.ts`、`data/guide/tocItems.test.ts`、`hooks/hooksInventory.test.ts`、`lib/matchmaker/round-store-failure.keys.test.ts`、`lib/scoreboard/recording/message-keys.test.ts`、`lib/sync/sync-status.keys.test.ts` | `join`／`resolve` 的結果只傳給 `readFileSync`、`readdirSync`、`existsSync`；比對的對象是檔案內容或 `readdirSync` 回傳的檔名，不是組出的路徑 |

非測試檔的 `nextjs-pickball/next.config.ts`、`vitest.config.ts`、`tests/e2e/**`、`hono-pickball/vitest.config.ts`、`hono-pickball/scripts/seed-test-account.ts` 也都只用 `node:path` 讀檔或定位，不在本 change 範圍。

**Rationale**：排除項在 Windows 上通過時，結果與 macOS 相同；失敗時只是訊息裡的路徑以 `\` 顯示，不影響判定。為它們加正規化不會改變任何結果，只會擴大改動。delta 的 Requirement 因此限定為「要與字面量、`/` 前綴或 regex 比對的路徑」，並明文排除只出現在失敗訊息中的路徑。

**Alternatives considered**：
- 一併把 `emojiFree`、`priceStars`、`network-free` 的訊息路徑也正規化：不改變任何判定，屬純外觀，不值得多動三個既有測試檔。
- 為「路徑正規化」新增一條 lint 規則或守門測試：要判斷「之後是否拿去比對」需要語意分析，不划算；改以 `CLAUDE.md` 記載慣例（D7）。

### Decision D3: 後端在設定層統一設 `testTimeout: 30_000`

**Choice**：在 `hono-pickball/vitest.config.ts` 的 `test` 區塊（`setupFiles` 之後、`globals` 註解之前）加入：

```ts
    // 逐路由驗證的 it 在較慢的開發機（四核筆電）上會超過 vitest 預設的 5 秒；
    // 統一在設定層放寬，不在個別測試檔另設逾時。
    testTimeout: 30_000,
```

縮排沿用該檔的 2 空白。

**取值依據**：
- 閒置時最慢的 it 為 5327 ms；30 秒約為它的 5.6 倍，留約五倍餘裕。
- 有其他負載時，逾時擴散到另外兩檔，但沒有逐 it 的秒數紀錄，所以以倍數留餘裕，而不是以「負載下最大值」為準。
- 代價：真正卡住的 it 要 30 秒才失敗（原本 5 秒）。整套本來就要約 364 秒，這個延遲可以接受；而且只有真的卡住時才會發生。

**Rationale**：
- 慢的不是個別請求，而是「單一 it 內逐路由驗證」的設計（Context 第 5 列）。
- 超過 2 秒的 it 分布在 7 檔共 22 個，會隨機器負載擴散，逐檔處理的清單會一直變。
- 在設定層設一次，後端所有測試的上限都是同一個數字，也與 `vitest.config.ts` 已集中管理固定 binding 的作法一致。
- pool 不覆寫此設定（Context 第 6 列）。

**Alternatives considered**：
- **逐檔 `vi.setConfig({ testTimeout })`**：要先選定哪些檔案；目前已知 3 檔，負載下的範圍還會變。漏掉一檔就是偶發失敗，而且每多一個慢測試就得記得補一行，數字也會分散在多處。
- **個別 it 的第三參數**：同上，而且要改到既有 it 的呼叫形狀，22 個以上的 it 都在候選範圍。
- **拆 it**（例如每條路由一個 it）：
  - 改變測試名稱與數量（後端 244 會變）。
  - 主 spec 以 it 名稱作為驗收錨點的條目，可能要跟著改。
  - 違背「每條路由在同一個 it 內被逐一守住」的原意。
  - 而且拆完之後，單一 it 在負載下仍可能接近 5 秒。
- **在 `package.json` 的 `test` script 加 `--testTimeout`**：單檔指令 `pnpm --filter ./hono-pickball test --run <path>` 會帶上，但直接執行 `vitest` 或從 IDE 執行時不會，設定來源會分成兩處。
- **只在 Windows 放寬**（依 `process.platform` 判斷）：慢的原因是 CPU 與負載，不是作業系統；依平台分歧會讓同一份測試在不同機器有不同上限，難以除錯。

### Decision D3b: 核心套件同樣在設定層設 `testTimeout: 30_000`

> coordinator 2026-12-10 裁定納入本 change（apply 1.1 的觀察，Context 第 11 列）。

**Choice**：在 `packages/pickball-core/vitest.config.ts` 的 `test` 區塊（`include` 之後）加入兩行繁體中文註解與 `testTimeout: 30_000,`，2 空白縮排；該檔既有註解不動。

```ts
    // 逐一動態匯入全部核心模組的 it 在較慢或負載高的開發機上會超過 vitest 預設的 5 秒；
    // 統一在設定層放寬，不在個別測試檔另設逾時。
    testTimeout: 30_000,
```

不加 `hookTimeout`：核心測試沒有任何 hook（Context 第 11 列），理由同 D4。

**取值依據**：
- 同一台機器、同一個 vitest 預設（5 秒）、同一類失敗：單一 it 內做多次較慢的操作，耗時隨機器負載變動。
- 兩個 workspace 用同一個數字，讀者不必記兩套上限。
- 9615 ms 是在外部負載 100% 下取得；30 秒約為它的 3 倍。
- **照實標明**：這個觀察是在外部負載 100% 下取得，閒置時該測試原本通過（runbook 起點基線 13／36 全過）；不宣稱閒置時也會失敗。

**Rationale**：本 change 的目的就是「測試不因開發機慢而失敗」，核心套件的逾時與後端同類，不應留到下一個 change。

**Alternatives considered**：
- **不改，只記錄為環境問題**：之後每個 change 的基線與驗收在負載下都會再踩到，而且無法分辨迴歸與負載。
- **逐檔 `vi.setConfig` 或 it 的第三參數**：理由同 D3。
- **前端 vitest 設定一併放寬**：目前沒有前端逾時的觀察，不在本 change（coordinator 裁定）。

### Decision D4: `hookTimeout` 維持預設，不調整

**Choice**：`hono-pickball/vitest.config.ts` 不加 `hookTimeout`。

**Rationale**：
- `hookTimeout` 只約束 `beforeAll`、`beforeEach`、`afterAll`、`afterEach`，而後端測試一個都沒有（Context 第 4 列）。
- `test/apply-migrations.ts` 是 `setupFiles`，由 `runSetupFiles` 以模組匯入執行，沒有包逾時（Context 第 6 列）。它只在每個測試檔開始前套用尚未套用的 migration。
- 加了這個設定也不會生效，反而讓讀者誤以為 migration 有逾時保護。
- 若日後後端測試加入 hook 且接近 10 秒預設，再於該 change 評估。

**Alternatives considered**：
- 一併設 `hookTimeout: 30_000` 以求對稱：沒有作用的設定只會增加誤解。
- 改用 `teardownTimeout` 等其他設定：與觀察到的失敗無關。

### Decision D5: `.gitattributes` 內容與 binary 清單

**Choice**：新增 root `.gitattributes`，內容如下（含註解，LF、UTF-8、結尾有換行）：

```gitattributes
# 文字檔一律以 LF 存入與取出，不受各機器 core.autocrlf 影響：
# 讀原始碼的守門測試（剝註解、逐行比對）只處理 LF。
* text=auto eol=lf

# 二進位檔不做換行轉換。目前 repo 內沒有這類檔案，預先標明常見的圖片與字型，避免日後誤判。
*.png binary
*.jpg binary
*.jpeg binary
*.gif binary
*.webp binary
*.avif binary
*.ico binary
*.woff binary
*.woff2 binary
*.ttf binary
*.otf binary
```

**Rationale**：
- `* text=auto eol=lf`：git 自動判定為文字的檔案，在 index 與工作樹都是 LF。依 git 的 gitattributes 文件 `eol` 一節，設定了 `eol` 屬性的檔案不受 `core.autocrlf`／`core.eol` 影響；tasks 5.6 以 `-c core.autocrlf=true` 的暫存 clone 實測驗證。
- 它只處理換行，不改編碼。
- 從根源修，讀原始碼的 17 個測試檔（Context 第 7 列）都不必各自處理 `\r\n`。
- binary 清單：repo 目前沒有二進位檔（Context 第 9 列），而 `text=auto` 會以內容中的 NUL 位元組判定二進位，所以不寫清單也安全。仍明列這個 Next.js 專案在 `public/` 最可能加入的圖片、圖示與字型，原因有二：
  - 明確關閉換行轉換與文字 diff／merge。
  - 小檔有被誤判為文字的可能。
- 不列 `pdf`、`zip`、`mp4`、`webm`：專案沒有提交這類檔案的用途。錄影產生的影片只在使用者裝置下載，不進 repo。即使日後加入，`text=auto` 仍會判定為二進位。
- `svg` 維持文字：svg 是 XML，現有 6 個皆為 `i/lf` 或 `i/none`。
- symlink：mode 120000 的項目，git 不套用換行轉換，不受影響。
- 不另寫 `*.sh text eol=lf`：已被 `*` 規則涵蓋，`.claude/hooks/stop-typecheck.sh` 目前為 `i/lf w/lf`。

**Alternatives considered**：
- **只寫 `* text=auto`**（不加 `eol=lf`）：Windows 上仍會依 `core.autocrlf=true` 取出 CRLF，問題不變。
- **`* text eol=lf`**（不加 `auto`）：會強制把所有檔案（包括日後的二進位檔）當成文字，可能毀損二進位檔。
- **只靠各機器的 `core.autocrlf=false`**：這是目前的繞法，不會跟著 repo 走；新 clone 會再踩到（runbook 教訓 33）。
- **讓讀原始碼的測試各自容忍 CRLF**（例如讀檔後 `.replace(/\r\n/g, "\n")`）：要改 17 個測試檔，日後新增的守門測試也要記得寫；而產品原始碼被以 CRLF 取出本身就與 macOS 不一致，應從根源處理。
- **加入 `.editorconfig` 的 `end_of_line = lf`**：只影響編輯器新寫入的內容，不影響 git 取出，不能取代 `.gitattributes`。

### Decision D6: 對既有 clone 的影響，以及 `git add --renormalize .`

**對這台機器的主 repo**：
- index 全是 `i/lf` 或 `i/none`（Context 第 8 列），所以 `git add --renormalize .` 應為 no-op。tasks 4.1 實際執行，並確認 `git status --porcelain` 只有 `A  .gitattributes`。
- 工作樹已是 LF，不會出現改動。
- 本機 `.git/config` 的 `core.autocrlf=false`、`core.eol=lf` 加入 `.gitattributes` 後已非必要，但無害，**保留不改**（runbook 教訓 33「不得改回」）。

**對 macOS／Linux clone**：`core.autocrlf` 預設未設定，工作樹本來就是 LF，沒有影響。

**對 CF Workers Builds**：在 Linux clone、取出 LF，沒有影響。

**對其他在本 change 之前以 CRLF 取出的 Windows clone**：
- `.gitattributes` 不會自動改寫已取出的檔案；切換 commit 時，git 只改寫內容有變動的檔案。
- 處置：在工作樹乾淨時執行一次 `git rm -r --cached -q .` 再 `git reset --hard`，讓所有檔案依新屬性重新取出。這會丟棄未 commit 的改動，文件須寫明。
- tasks 5.6 在 repo 外的暫存 clone 實測這組步驟：先 clone `main` 重現 CRLF，再切到分支，執行步驟後確認沒有 `w/crlf`。只有實測通過的步驟才寫進 `CLAUDE.md`。

**Alternatives considered**：
- 文件只寫「刪掉 clone 重新 clone」：可行，但比較重；兩者都寫，以重新取出為主。
- 文件寫 `git add --renormalize .`：它只更新 index，不改寫工作樹的 CRLF 檔，對既有 clone 沒有幫助。

### Decision D7: 文件寫在哪裡、寫什麼

**Choice**：

1. root `CLAUDE.md`「執行環境注意」最後新增一條，內容如下（措辭可由 Implementer 微調，但事實與數字不得增減）：

   ```markdown
   - **Windows 開發機**（Git Bash＋PowerShell）：
     - **換行一律 LF**：root `.gitattributes`（`* text=auto eol=lf`）讓文字檔不論 `core.autocrlf` 都以 LF 取出，讀原始碼的守門測試（剝註解、逐行比對）依賴這點。Git for Windows 的系統層預設為 `core.autocrlf=true`，在加入 `.gitattributes` 之前取出的 clone 工作樹可能仍是 CRLF，須在工作樹乾淨時重新取出一次：`git rm -r --cached -q .` 後 `git reset --hard`（會丟棄未 commit 的改動）；完成後 `git ls-files --eol` 不應出現 `w/crlf`
     - **pnpm 指令一律在 repo 內執行**：在 repo 外的 cwd 執行 `pnpm --dir …`，corepack 會改用 pnpm 12.9.1 並以 `ERR_PNPM_BAD_PM_VERSION` 失敗
     - **後端測試較慢**：在四核筆電（i5-8300H）上整套約 6 分鐘，逐路由驗證的單一 it 可超過 5 秒，所以 `hono-pickball/vitest.config.ts` 的 `testTimeout` 為 30 秒；核心套件的模組邊界測試在外部負載下也曾超過 5 秒，`packages/pickball-core/vitest.config.ts` 同為 30 秒。重負載指令一次只跑一個，同時跑會讓逾時增加而誤判
     - **路徑分隔符**：測試以 `node:path` 組出的路徑若要與字面量或 `/` 前綴比對，先以 `split(sep).join("/")` 正規化（Windows 以 `\` 分隔）
     - **後端測試偶發 `bad port`**：Windows 的 TCP 動態埠範圍可能含低埠號（本機 `netsh int ipv4 show dynamicport tcp` 為 1024～15000），其中有 undici 依 Fetch 規範封鎖的埠（如 6000、6665～6669、10080）；workerd 分到這類埠時，pool 會報 `Failed to start cloudflare-pool worker … fetch failed … bad port`，該測試檔整檔沒跑、其餘全過，不是逾時。重跑即可，不要因此改測試或逾時設定
     - **子程序不要以 `pnpm` 為執行檔啟動**：不經 shell 的 `execFileSync("pnpm", …)` 在 Windows 上只會找 `pnpm.exe`（fnm／corepack 只有 `pnpm.CMD`），Volta 的 `pnpm.exe` 又會把自己的目錄從子程序的 PATH 移除，下一層再呼叫就 `spawnSync pnpm ENOENT`。腳本與 E2E helper 一律以 `execFileSync(process.execPath, [<JS 進入點>, …參數])` 執行（wrangler 為 `hono-pickball/node_modules/wrangler/bin/wrangler.js`）；不要改用 `shell: true` 或 `execSync`，Node 只把參數以空白串接後交給 shell、不會跳脫，SQL 與路徑會被 shell 解析
   ```

   第六點為 5.8 gate 後經 coordinator 裁定追加（D10）；「不會跳脫」的主詞原寫「Windows」，依 D 組 Stage 2 意見改為「Node」（各平台皆然）。

   第七點「E2E」為 5.8 gate 結果入帳時經 coordinator 2026-12-10 裁定追加（D11），接在第六點之後，內容如下（措辭可由 Implementer 微調，但事實與數字不得增減；整點不超過約 12 行；Google Fonts 偶發 500 不寫入。E 組 Stage 2 的 non-blocking N1～N5 經 coordinator 2026-12-10 裁定全數採納，下列為採納後的版本：`.next` 寫出路徑 `nextjs-pickball/.next`；逾時改為「firefox 大量、recording 與 mobile-chrome 少數」，並區分降 workers 即過的負載逾時與降 workers 仍失敗的 WebKit 已知失敗；行號註明以 2026-12-10 為準；404 相關測試註明 gate 以 `--workers=1` 跑；跑過後下一輪前先重啟 dev server）：

   ```markdown
     - **E2E**（Playwright）：
       - **以 `--workers=2` 執行**：預設 workers 為邏輯核心數的一半（i5-8300H 為 4），四核機器還要同時跑 Turbopack dev server 與 wrangler dev，firefox 會大量逾時，recording、mobile-chrome 也有少數逾時；實測 firefox 整段 96 failed → `--workers=2` 時 0 failed，耗時反而由 24m44s 減為 12m00s。這類逾時降 workers 重跑即過（mobile-chrome 的 4 個以 `--workers=1` 重跑通過）
       - **WebKit 已知失敗 10 個**：Playwright 1.60.0 附的 Windows 版 WebKit 在 client 端換頁（`experimental.viewTransition` 的換頁過場）時 renderer 會 crash，`nextjs-pickball/tests/e2e/specs/` 的 `match-stage.spec.ts:168`、`route-view-transition.spec.ts:38`／`:49`／`:79`、`tour.spec.ts:78`（行號以 2026-12-10 為準）這 5 個測試在 `webkit`、`mobile-safari` 兩個 project 為已知失敗：點擊後 `toHaveURL` 逾時，以 `--workers=1` 重跑仍失敗（mobile-safari 的 `tour.spec.ts:78` 偶爾通過）。mobile-chrome 在 `route-view-transition.spec.ts` 的同類逾時降 workers 即過，屬上一項的負載。不是產品錯誤，macOS 不受影響；不要為了讓它們通過而改產品或測試
       - **請求過不存在的網址後 `next dev` 會持續吃 CPU**：第一次回應不存在的網址（編譯 `nextjs-pickball/app/global-not-found.tsx`）後，即使沒有請求也佔用約一半以上的 CPU、記憶體持續增加，之後的測試會逾時；是否只發生在 Windows 尚未驗證。請求不存在網址的測試排到最後、以 `--workers=1` 跑：各瀏覽器 project 的「全站 404 頁」，以及 `i18n` 中名稱符合 `404 頁|關閉 JavaScript 時切換鈕仍指向|/en/no-such-page` 的 8 個（先以 `--grep-invert` 排除，最後再以 `--grep` 單獨跑）。跑過這些測試後，下一輪前先重啟 dev server（`reuseExistingServer` 會重用仍在吃 CPU 的那一個）；強制結束 dev server 後 `nextjs-pickball/.next` 快取可能損壞，重啟前先刪除 `nextjs-pickball/.next`
       - **非互動執行設 `PLAYWRIGHT_HTML_OPEN=never`**：有失敗時 HTML reporter 會開報告並等待
       - **globalSetup 的 seed 偶發 `fetch failed`**：`wrangler d1 execute DB --local …` 偶爾以 `fetch failed` 結束、0 個測試執行（約 20 次 globalSetup 出現 1 次），重跑即可
   ```

2. `hono-pickball/CLAUDE.md`「測試慣例」中，在「`vitest.config.ts` 用 `cloudflareTest()` plugin…」那一條之後新增一條：

   ```markdown
   - **逾時上限在設定層統一放寬**：`vitest.config.ts` 的 `testTimeout` 為 30 秒（vitest 預設 5 秒）。逐路由驗證的 it（如 `test/expected-user-guard.test.ts`）在四核筆電閒置時最慢約 5.3 秒，有其他負載時更慢。不要在個別測試檔以 `vi.setConfig` 或 it 的逾時參數另設，也不要為此拆 it。`hookTimeout` 維持預設：後端測試沒有 `beforeAll`／`beforeEach` 等 hook，`setupFiles` 的 `test/apply-migrations.ts` 以模組匯入執行，不受其約束
   ```

3. `packages/pickball-core/CLAUDE.md`「測試」中，在「`pnpm test`＝vitest…」那一條之後新增一條（verify 第 1 輪 S4 納入）：

   ```markdown
   - **逾時上限在設定層統一放寬**：`vitest.config.ts` 的 `testTimeout` 為 30 秒（vitest 預設 5 秒）。`test/module-boundary.test.ts` 在單一 it 內逐一動態匯入全部核心模組，外部負載下曾超過 5 秒。不要在個別測試檔以 `vi.setConfig` 或 it 的逾時參數另設，也不要為此拆 it。
   ```

   句尾的「。」為 C 組補審後經 coordinator 裁定補上（同節其他條目皆以句號結尾）。

其餘段落一字不動。不改 `AGENTS.md`：依 `dev-workflow`「agent 資產與設計文件只有一份來源」，規則內文只放在 `CLAUDE.md`。

**Rationale**：Windows 注意事項屬執行環境，放在 root「執行環境注意」，與既有的 macOS `uniq`、殘留 dev server 等注意事項並列。後端與核心套件的逾時規則屬各自 workspace 的測試慣例；root 與兩個 workspace 的文件各寫自己層級的內容，不重複內文。

**Alternatives considered**：
- 寫進 README「部署前手動檢查清單」：清單是步驟，不是環境注意事項；而且 P4（`preflight-script`）會改 README，避免衝突。
- 寫進 `nextjs-pickball/CLAUDE.md` 的測試架構：路徑分隔符的慣例同時適用核心套件，放 root 較合適。

### Decision D8: TDD 分層與誠實標註

**Choice**：

| 項目 | 標註 | 修改前的證據 | 修改後的驗收 |
|---|---|---|---|
| `client-data-imports.test.ts` | **環境性紅燈的修正（非 TDD）** | 既有 it 在 Windows 上本來就紅（Context 第 1 列的實際訊息）；apply 2.1 再實跑一次並記錄 | 單檔 1 passed；前端全套 0 failed |
| `hono-pickball/vitest.config.ts` | **環境性紅燈的修正（非 TDD）** | coordinator 的全套實測（Context 第 3 列）；apply 3.1 再單檔實跑 `expected-user-guard.test.ts` 一次並照實記錄 | 後端全套計入的兩次皆 0 failed（D9） |
| 三處子程序（D10） | **環境性紅燈的修正（非 TDD）** | coordinator 5.8 gate 的實跑（Context 第 13 列）；不為了再看一次紅燈而重跑 gate | `db:migrate:local`／`db:seed:local` 直接執行成功；兩個 E2E 冒煙 passed；`hono-pickball/test/seed-test-account.test.ts` 為 regression guard（只涵蓋 SQL 產生，不涵蓋子程序） |
| `packages/pickball-core/vitest.config.ts` | **環境性紅燈的修正（非 TDD）** | apply 1.1 已實跑的那一次（1 failed，9615 ms，外部負載 100%，Context 第 11 列）；不為了再看一次紅燈而重跑 | 核心全套 13／36 全過 |
| `.gitattributes` | **不適用 TDD**（repo 設定檔） | 無 | renormalize no-op；暫存 clone 無 `w/crlf` |
| 三份 `CLAUDE.md` | **不適用 TDD**（文件） | 無 | Stage 1 逐點核對 |

**Rationale**：
- `client-data-imports.test.ts` 與兩個 vitest 設定改的是既有測試與測試設定本身，沒有產品行為可以「先寫失敗測試再實作」。它們的紅燈是既有的、由環境造成的，所以不是 TDD 的 RED，也不能宣稱為 RED／GREEN。
- D10 的子程序修正同屬環境性紅燈：修的是測試工具的啟動方式，沒有產品行為可以先寫失敗測試。
- tasks 沿用 schema 的 `RED`／`GREEN` 前綴，只是為了讓 apply 解析勾選。標題一律加註「環境性紅燈，非 TDD」，紀錄寫實際失敗訊息與修改後的通過數字。
- 前端的「測試基礎建設、各種 `*.config.*`」本來就屬 `nextjs-pickball/CLAUDE.md` 的 TDD 例外層；後端的 `vitest.config.ts` 同屬設定層。
- **不得以 mutation check 偽造紅燈**：不得暫改斷言、縮短逾時或改回 CRLF 來製造失敗。
- 3.1 單檔執行若因負載較輕而通過，照實記錄「單檔通過」，以 coordinator 的全套實測為修改前證據，**不得為了看到紅燈而反覆重跑**。

### Decision D9: delta 以 ADDED 七條、MODIFIED 一條

**Choice**：`dev-workflow` ADDED 七條、MODIFIED 一條（本文長度以 `openspec show --json --deltas-only` 量測）：
- 「單元測試不依賴作業系統的路徑分隔符」（314 字）
- 「後端測試的逾時上限須涵蓋較慢的開發機」（446 字）
- 「核心套件測試的逾時上限與後端一致」（363 字；apply 1.1 後經 coordinator 裁定新增，D3b）
- 「repo 內的文字檔一律以 LF 取出」（254 字）
- 「Windows 開發環境的注意事項記載於 CLAUDE.md」（propose 時 315 字；apply 5.3 後追加 `bad port` 一點為 350 字；verify 第 1 輪 S4 後加入 `packages/pickball-core/CLAUDE.md` 一句為 435 字；5.8 gate 後追加子程序一點為 474 字）
- 「測試工具啟動子程序的方式須可在 Windows 執行」（482 字；初稿 498 字，Final 複審後刪去相對修改前的「`stdio` 與錯誤處理不變」一句（該要求留在 design D10）；5.8 gate 後經 coordinator 裁定新增，D10）
- 「Windows 上執行 E2E 的注意事項記載於 CLAUDE.md」（473 字，1 個 Scenario；Stage 2 的 N4／N5 經 coordinator 裁定採納後補「以 `--workers=1` 跑」「跑過後下一輪前先重啟 dev server」並精簡措辭，為 499 字；5.8 gate 結果入帳時經 coordinator 裁定新增，D11。不改上一條「Windows 開發環境的注意事項記載於 CLAUDE.md」，該條已 474 字）
- MODIFIED「E2E 登入夾具」（D10，coordinator 授權）：整條逐字複製主 spec 現行內容（主 spec 中該條沒有區塊尾分隔線，以下一條標題前的空行為界），只改寫死 `pnpm --dir <hono-pickball> exec wrangler d1 execute …` 的那一句；以 `diff` 確認其餘一字未動，Scenario 標題、test 名稱與驗收錨點不動。`ensureTestAccountSeeded()` 那句沒有寫指令，不改；啟動方式由上一條 ADDED 規定，MODIFIED 只負責改正寫死的字樣，兩者不重複規定。
  - 該條本文 2476 字（`openspec show --json --deltas-only` 量測），主 spec 原本就超過 500 字，change 層級 `validate --strict` 因此多一則 WARNING：`⚠ [WARNING] dev-workflow/spec.md: MODIFIED "E2E 登入夾具": Requirement text is very long (>500 characters). Move examples and edge cases into scenarios, or split it into separate requirements that each state one behavior.`（`--strict` 時因此印出 `Change 'windows-test-compat' has issues` 並 exit 1；不加 `--strict` 為 `Change 'windows-test-compat' is valid`，附同一則 WARNING）。原因是既有 Requirement 的長度，不是本次新增的內容；coordinator 裁定接受，除此之外不得有其他 WARNING。
  - 封存後 `validate --specs --strict` 的 WARNING 數不因此增加：scratchpad 複本（2026-12-10，含本 delta 的 `openspec/` 全目錄）封存前 `validate --specs --strict` 為 0 ERROR／150 WARNING，`openspec archive windows-test-compat -y` 回報 `+ 6, ~ 1, - 0, → 0`，封存後仍為 0 ERROR／150 WARNING；`dev-workflow` 為 Requirement 33、Scenario 85，python 計數法回報無重複，`pnpm --dir <hono-pickball> exec wrangler` 字樣 0 筆。主 spec 的「E2E 登入夾具」原本就因過長計入那 150 則之中，封存只是改寫同一條。複本用完已刪除
  - 5.8 gate 結果入帳後重做（2026-12-10，ADDED 七條／十五個 Scenario 加 MODIFIED 一條）：封存前 0 ERROR／150 WARNING，`openspec archive windows-test-compat -y` 回報 `+ 7, ~ 1, - 0, → 0`，封存後仍為 0 ERROR／150 WARNING；`dev-workflow` 為 Requirement 34、Scenario 86，python 計數法回報無重複。複本用完已刪除

ADDED 七條標題與十五個 Scenario 標題都不與主 spec 既有標題重名（E2E 注意事項那一條與其 Scenario 為 5.8 gate 結果入帳時新增，`git grep` 主 spec 與 `openspec/changes/**` 皆 0 筆；子程序那一條與其三個 Scenario 為 5.8 gate 後新增，同樣以 python 計數法對照主 spec 與 `openspec/changes/*/specs/**` 全部標題，除本 delta 本身外皆 0 筆；已逐一對照主 spec 的 `### Requirement:` 與 `#### Scenario:` 清單；核心套件那一條（「核心套件測試的逾時上限與後端一致」）與其兩個 Scenario 另以 python 計數法對照主 spec 與 `openspec/changes/*/specs/**` 全部標題，皆為 0 筆）。

核心套件那一條獨立成條、不併入後端那一條：後端那一條本文已 446 字，併入會超過 500 字；而且兩者的驗收指令與檔案不同。

**verify 第 1 輪後的修訂**（2026-12-10，標題與 Requirement 本文皆不動）：
- W1：「後端單元測試在較慢的開發機上連跑兩次全數通過」原本的 GIVEN「沒有其他重負載指令同時執行」與 THEN「兩次皆 0 failed」，與 5.3 的實際經過（外部負載 100%、第二次因 `bad port` 整檔未執行）不符，也與 root `CLAUDE.md` 的 `bad port` 一點（重跑即可）矛盾。改為：GIVEN「本 repo 沒有其他重負載指令同時執行」（外部負載不在本 repo 可控範圍）；WHEN 加上「pool 啟動失敗（如 `bad port`）使測試檔整檔未執行的那一次不計入，照實記錄後補跑」；THEN 只對計入的兩次要求 29 檔全數執行、0 failed；驗收記錄每一次（含未計入的那一次）。依修訂後的 Scenario，5.3 的第一、三次計入。
- S4：「Windows 開發環境的注意事項記載於 CLAUDE.md」加入 `packages/pickball-core/CLAUDE.md` 一句，Scenario 的 WHEN／THEN／驗收改為三份文件（Scenario 標題不動）。

**Rationale**：
- 最接近的既有 Requirement「後端測試在 workerd runtime 中執行」本文遠超過 500 字。MODIFIED 要貼完整原文，會在 strict 驗證新增 WARNING；而且逾時與「在 workerd 中執行」是不同關注點。
- 「部署前品質門檻」講的是檢查清單，與環境相容性無關。
- 各項各自獨立，ADDED 每條只講一件事，封存後最容易讀。

**Alternatives considered**：
- 合併成一條「單元測試須可在 Windows 執行」：本文會超過 500 字，Scenario 混雜三種驗收方式。
- 不為文件另立 Requirement：主 spec 已有「多語系的開發慣例記載於 CLAUDE.md」等同型條目，記載與否應可驗收。

### Decision D10: 測試工具以 `process.execPath` 執行 JS 進入點，不經 pnpm 與 shell

**Choice**（5.8 gate 後經 coordinator 2026-12-10 裁定納入，方案 A）：
- 三處子程序一律以 `execFileSync(process.execPath, [<JS 進入點>, ...參數], { cwd: <hono-pickball>, stdio: <原值> })` 啟動：

  | 檔案 | 進入點與參數 | `stdio` |
  |---|---|---|
  | `hono-pickball/scripts/seed-test-account.ts` | `<projectRoot>/node_modules/wrangler/bin/wrangler.js` `d1 execute DB --local --env local --file <sqlPath>` | `inherit`（不變） |
  | `nextjs-pickball/tests/e2e/helpers/test-account.ts` 的 `ensureTestAccountSeeded()` | 依序 `<honoRoot>/node_modules/wrangler/bin/wrangler.js` `d1 migrations apply DB --local --env local`，與 `<honoRoot>/scripts/seed-test-account.ts`（無參數） | `pipe`（不變） |
  | `nextjs-pickball/tests/e2e/helpers/user-data.ts` 的 `clearTestAccountUserData()` | `<honoRoot>/node_modules/wrangler/bin/wrangler.js` `d1 execute DB --local --env local --command <sql>` | `pipe`（不變） |

- wrangler 進入點以各檔既有的後端根目錄常數（`projectRoot`／`honoRoot`）`join(…, "node_modules", "wrangler", "bin", "wrangler.js")` 組出，不新增共用模組；`wrangler@4.99.0` 的 `package.json` `bin` 欄位即為 `./bin/wrangler.js`。
- 錯誤處理不變：
  - `user-data.ts` 的 catch 仍只回報表名與 exit status，不帶指令全文（指令內含 SQL 與測試帳號 email）。
  - seed 腳本仍在 `finally` 刪除暫存目錄，失敗時 `process.exitCode = 1`。
  - `test-account.ts` 仍不攔截錯誤。
- `test-account.ts` 以一行註解說明參數與 `package.json` 的 `db:migrate:local`／`db:seed:local` 相同、兩邊要一起改。
- `auth` 主 spec 對 seed 腳本的規定（「**只**以 `wrangler d1 execute DB --local --env local --file <暫存檔>` 執行」「全檔不含 `--remote`」）在新作法下仍成立，不需要 `auth` delta。
- 主 spec `dev-workflow`「E2E 登入夾具」寫死了 `pnpm --dir <hono-pickball> exec wrangler …`，以 MODIFIED 改正（D9）。未封存的其他 change 沒有 MODIFIED 或引用這一條（`git grep -n "E2E 登入夾具" -- openspec/changes` 除本 change 外只命中 `archive/`）。

**Rationale**：
- 成因見 Context 第 13 列：Windows 上不經 shell 的 `execFileSync("pnpm")` 只找 `pnpm.exe`，fnm／corepack 只提供 `pnpm.CMD`。這台機器的外層呼叫能成功，只是因為 Volta 的 `pnpm.exe` 在 PATH 上。
- 只改內層兩處（方案 B）不穩：只要啟動鏈中有任何一層是由 Volta 的 `pnpm.exe` 啟動（例如某個工具不經 shell 直接 spawn `pnpm`，P4 的 preflight 之後就可能如此），Volta 會把自己的目錄從子程序的 PATH 移除，留下的 `execFileSync("pnpm")` 就會 `ENOENT`，與這次內層失敗是同一個機制。三處一致改掉才是穩定狀態（coordinator 裁定）。
- `process.execPath` 是正在執行的 Node，不靠 PATH 解析；參數以陣列傳遞，SQL 與路徑不經 shell 解析；macOS／Linux 上行為相同。

**Alternatives considered**：
- 方案 B（只改 seed 腳本與 `test-account.ts`）：見上，排除。
- `execSync` 固定字串：`user-data.ts` 的 SQL 與各處路徑會交給 shell 解析，違反「含資料的字串不得交給 shell」，排除。
- 以 `process.env.npm_execpath` 重新呼叫 pnpm：Context 第 13 列 ④ 實測為 `undefined`（gate 以 `pnpm … exec` 啟動），排除。
- `shell: true` 加參數陣列：Node 只把參數以空白串接後交給 shell、不會跳脫（各平台皆然；Windows 的 cmd.exe 另有 `%`、`^` 等特殊字元），Node 24 另有 DEP0190，排除。
- 直接 spawn `pnpm.cmd`：Node 18.20.2／20.12.2 起不經 shell 執行 `.cmd`／`.bat` 會 `EINVAL`，排除。
- 以 `process.execPath` 執行 Node 內附 corepack 的 `pnpm.js`：依賴 Node 安裝目錄的配置，且 Node 25 起不再內附 corepack，排除。
- 由 helper 讀 `package.json` 的 script 字串再拆成參數執行：要自行解析 script 字串，比重複兩行參數更脆弱，排除。

**守門測試的評估（不新增）**：
- helper 不再經過 `package.json` 的兩個 script。重複的只有 migrate 的參數 `d1 migrations apply DB --local --env local` 與 seed 腳本的路徑；seed 的邏輯仍只在 `scripts/seed-test-account.ts` 一處。
- 漂移的後果是 E2E globalSetup 與手動指令的行為不同，例如 script 日後多一個步驟而 helper 沒跟上。
- 要以單元測試比對參數，得讓前端 vitest 匯入 E2E helper（Playwright 以 CJS 載入、依賴 `__dirname`），或另抽常數模組；改動面大於被保護的兩行，也會使前端測試數改變。
- 因此改以 helper 內一行註解指向兩個 script，並列入 Risks。

### Decision D11: 5.8 gate 的失敗只記入文件，不修 WebKit、不改 Playwright 設定

**Choice**（coordinator 2026-12-10 裁定）：
- gate 的失敗分三類：
  - 負載：firefox 96、mobile-chrome 4、recording 2（Context 第 14 列），降 workers 後全過。
  - Windows 版 WebKit 特有：5 個測試 × `webkit`、`mobile-safari` 兩個 project，共 10 個（第 15 列）。
  - 環境偶發：globalSetup 的 seed `fetch failed` 一次（第 17 列）。
  - `next dev` 在回應不存在網址後失控（第 16 列）不另成一類：gate 以執行順序避開。
- 沒有任何一項是本 change 的迴歸：`git diff main --stat` 在 `nextjs-pickball/{app,components,hooks,lib}`、`nextjs-pickball/tests/e2e/{specs,i18n,recording,user-data}`、`nextjs-pickball/{playwright,next}.config.ts`、`hono-pickball/src`、`packages/pickball-core/src` 只有 `components/guide/client-data-imports.test.ts` 一檔（單元測試）。產品程式與 E2E spec 與 `main` 逐位元組相同，上述失敗在 `main` 上必然相同；未另開 worktree 重跑 `main`。
- WebKit 的 10 個不在本 change 修，記為 Windows 上的已知失敗；之後各 change 在這台機器上的 gate 以「除這 10 個之外全綠」為準。
- 併入本 change 的只有文件：root `CLAUDE.md`「Windows 開發機」第七點「E2E」（D7），以及 delta ADDED「Windows 上執行 E2E 的注意事項記載於 CLAUDE.md」。
- 不改 `playwright.config.ts`、任何 spec 檔與產品程式；workers 只以 CLI 旗標處理（一般以 `--workers=2`；請求不存在網址的測試照 gate 實際的跑法以 `--workers=1`，`--workers=2` 下未驗證）。
- 文件須讓讀者分得出兩種 `toHaveURL` 逾時：降 workers 即過的負載逾時（如 mobile-chrome 的 `route-view-transition.spec.ts:38`、`:79`），與降 workers 仍失敗的 WebKit 已知失敗；並提醒跑過請求不存在網址的測試後先重啟 dev server（`reuseExistingServer` 會重用仍在吃 CPU 的那一個）。這兩點與 `.next` 的路徑、行號的基準日，為 E 組 Stage 2 的 N1～N5，經 coordinator 裁定採納。
- 清 `.next` 後首次啟動偶發全站 500（`next/font/google`，四次乾淨啟動遇到兩次）樣本太少，不寫進 `CLAUDE.md`，只記在 tasks 5.8。

**Rationale**：
- WebKit 的 crash 發生在瀏覽器內，產品程式無從處理；要讓 gate 全綠只能在 spec 檔加平台條件式 skip，這是測試涵蓋範圍的決定，留給使用者。
- 合適的 workers 數取決於機器的核心數與同時執行的 dev server；寫進 `playwright.config.ts` 會改變 macOS 上的預設行為，以 CLI 旗標處理只影響這台機器。
- `next dev` 的失控在 `main` 上既有，發生在 Next.js 編譯 `global-not-found` 的過程，不屬本 change（測試在 Windows 上的相容性）的範圍；先以執行順序避開並記錄。
- 下一個在這台機器上跑 gate 的 agent 一定會再遇到這些現象，寫進 `CLAUDE.md` 可避免重新調查。

**Alternatives considered**：
- 在 5 個測試加「`webkit` 且 Windows 時 skip」的條件式 skip：屬測試涵蓋範圍的決定，而且要改 spec 檔，留給使用者，不採用。
- 在 `playwright.config.ts` 設 `workers: 2` 或依核心數計算：改變其他平台的預設行為，且 Non-Goals 已排除改 `playwright.config.ts`，不採用。
- 把 404 相關測試移到獨立 project，或改 `next.config.ts`：要改 Playwright 或產品設定，不採用。
- 以 `git worktree` 在 `main` 重跑對照：產品程式與 E2E spec 逐位元組相同，結果必然相同，重跑只增加負載、不增加資訊，不採用。
- 把 Google Fonts 偶發 500 一併寫進 `CLAUDE.md`：只有四次中兩次的觀察，成因未查，不採用。

## 既有測試檔變動清單

| 檔案 | 變動 | 理由 |
|---|---|---|
| `nextjs-pickball/components/guide/client-data-imports.test.ts` | `node:path` 匯入加 `sep`；新增檔內函式 `toPosixPath`（含一行註解）；第 13、42 行的回傳值改經 `toPosixPath`。期望值、it 名稱、掃描範圍、斷言不動 | D1：Windows 上 `join`／`relative` 以 `\` 分隔，使既有 it 失敗並使相對路徑匯入漏判 |
| `hono-pickball/vitest.config.ts`（測試設定） | `test` 區塊加 `testTimeout: 30_000` 與兩行註解，其餘不動 | D3：閒置時最慢 it 為 5.3 秒，超過預設 5 秒；負載下逾時擴散 |
| `packages/pickball-core/vitest.config.ts`（測試設定） | `test` 區塊加 `testTimeout: 30_000` 與兩行註解，既有註解與其餘設定不動 | D3b：外部負載 100% 時模組邊界測試的一個 it 為 9615 ms，超過預設 5 秒（閒置時原本通過） |
| `nextjs-pickball/tests/e2e/helpers/test-account.ts`（E2E helper） | `ensureTestAccountSeeded()` 的 `execFileSync("pnpm", …)` 改為以 `process.execPath` 依序執行 wrangler 進入點與 seed 腳本，`cwd` 為後端目錄，`stdio: "pipe"` 不變；加一行註解說明與 `package.json` script 各一份。其餘函式與匯出不動 | D10：PATH 上沒有 `pnpm.exe` 時 globalSetup 失敗（Context 第 13 列），所有 E2E 都跑不起來 |
| `nextjs-pickball/tests/e2e/helpers/user-data.ts`（E2E helper） | `clearTestAccountUserData()` 的 `execFileSync("pnpm", …)` 改為以 `process.execPath` 執行 wrangler 進入點，`cwd` 為後端目錄，`stdio: "pipe"` 不變。SQL 組法、catch 內的錯誤訊息與 `expectedUserHeaders()` 不動 | D10：同型呼叫，這台機器只因外層 PATH 剛好有 Volta 的 `pnpm.exe` 才沒失敗；主 spec「E2E 登入夾具」寫死的指令以 MODIFIED 改正 |

其他測試檔零修改（D2 的排除項全部不動）；E2E spec 檔與 `playwright.config.ts` 不動。

## 其他改動檔

| 檔案 | 變動 | 理由 |
|---|---|---|
| `.gitattributes`（新增） | D5 的內容 | 新的 Windows clone 以 LF 取出 |
| `hono-pickball/scripts/seed-test-account.ts`（後端工具腳本，不屬 `src/**`） | `execFileSync("pnpm", ["exec", "wrangler", …])` 改為以 `process.execPath` 執行 wrangler 進入點；參數、`cwd`、`stdio: "inherit"`、catch 與 `finally` 不動 | D10：Context 第 13 列的直接失敗點 |
| `CLAUDE.md` | 「執行環境注意」新增「Windows 開發機」一條（D7；第六點為 5.8 gate 後追加；第七點「E2E」為 5.8 gate 結果入帳時追加，D11） | 記載已驗證的 Windows 注意事項 |
| `hono-pickball/CLAUDE.md` | 「測試慣例」新增逾時上限一條（D7） | 記載設定層逾時的取值與規則 |
| `packages/pickball-core/CLAUDE.md` | 「測試」新增逾時上限一條（D7 第 3 項，verify 第 1 輪 S4 納入） | 核心套件的逾時規則原本只寫在 root `CLAUDE.md`，在核心套件的文件內找不到 |

## Risks / Trade-offs

- [Risk] 30 秒上限會延後「真正卡住」的回報（5 秒 → 30 秒）→ Mitigation：只有卡住時才會發生，整套本來就約 6 分鐘；卡住的 it 仍會失敗並顯示逾時訊息。
- [Risk] 負載更重時，連 30 秒也不夠，或其他慢 it 擴散 → Mitigation：tasks 5.3 記錄兩次全套的最慢 it 耗時；若接近 30 秒，交 coordinator 另開 change 調查根因。不在本 change 內再加大上限。
- [Risk] 單獨跑 `expected-user-guard.test.ts` 可能不逾時，修改前證據不足 → Mitigation：以 coordinator 的全套實測為主要證據，單檔結果照實記錄，不反覆重跑（D8）。
- [Risk] `.gitattributes` 使其他既有 Windows clone 出現「看似已修改」或仍是 CRLF 的檔案 → Mitigation：D6 的一次性重新取出步驟經暫存 clone 實測後寫進 root `CLAUDE.md`。
- [Risk] 日後有工具要求 CRLF 的檔案（例如 `.bat`、`.cmd`）→ Mitigation：目前 repo 沒有這類檔案；真的需要時在 `.gitattributes` 為該副檔名加 `eol=crlf`。
- [Risk] `git add --renormalize .` 意外改動檔案 → Mitigation：Context 第 8 列已確認 index 沒有 CRLF 或混合換行；tasks 4.1 要求 porcelain 只有 `.gitattributes`，否則停下回報，不得 commit 其他檔。
- [Risk] 後端全套偶發 `bad port`（Context 第 12 列），使某個測試檔整檔沒跑 → Mitigation：與逾時無關，重跑即可；判斷方式與處置寫進 root `CLAUDE.md`「Windows 開發機」（D7 第五點，coordinator 2026-12-10 裁定追加）。不改測試、逾時或系統的動態埠設定。
- [Risk] 日後若加入不含 NUL 位元組、但含 CRLF 位元組的二進位檔，`git ls-files --eol` 會顯示 `i/crlf w/crlf attr/-text`，文件中「不應出現 `w/crlf`」的檢查會誤報（結果本身正確）→ Mitigation：目前 repo 沒有二進位檔，真正的圖片與字型通常含 NUL；不處置（C 組 Stage 2 的 non-blocking 意見，coordinator 裁定記入 Risks）。
- [Risk] 前端 vitest 仍為預設 5 秒，外部負載下可能出現同類逾時 → Mitigation：目前沒有觀察，不在本 change（coordinator 裁定）；5.2 若出現失敗則停下回報，並區分 vitest 的 `Test timed out in 5000ms`、testing-library 的 `waitFor`／`findBy` 逾時或其他原因。
- [Risk] Windows 上的 E2E 從未跑過，gate 可能出現 Windows 特有失敗 → Mitigation：本 change 不預先處理；gate 失敗先記錄並對照 `main`，是否併入本 change 由 coordinator 判斷（runbook P0「gate」）。實際：5.8 gate 第一段即遇到 Context 第 13 列，coordinator 裁定併入（D10）；修好後的全瀏覽器 gate 量到 Context 第 14～17 列，裁定只記入文件（D11）。
- [Risk] Windows 上的 gate 因 WebKit 的 10 個已知失敗而無法全綠，真正的迴歸可能被當成已知失敗 → Mitigation：已知失敗以檔名與行號列在 root `CLAUDE.md`，gate 以「除這 10 個之外全綠」為準，清單外的 webkit／mobile-safari 失敗照常調查；macOS 上這 5 個測試照常涵蓋（D11）。
- [Risk] helper 與 `package.json` 的 `db:migrate:local`／`db:seed:local` 指令內容各有一份，日後改 script 時 helper 可能沒跟上 → Mitigation：重複的只有 migrate 參數與 seed 腳本路徑；`test-account.ts` 以註解指向兩個 script；不另加守門測試（D10）。
- [Risk] 三處依賴 `hono-pickball/node_modules/wrangler/bin/wrangler.js` 這個路徑；wrangler 日後若搬動進入點，globalSetup 與 seed 會以找不到模組明確失敗 → Mitigation：升級 wrangler 時以 tasks 4b.5 的 `db:migrate:local`／`db:seed:local` 與 4b.6 的冒煙重驗。
- [Risk] 子程序改由執行 Playwright（或 seed 指令）的那個 Node 執行，seed 腳本的 type stripping 需要 Node 22.18 以上才不必加旗標 → Mitigation：`process.execPath` 是執行 Playwright 的那個 Node，不一定是 root `.node-version` 的 22.22.2（本機經 pnpm 執行時為 v24.15.0，runbook 教訓 35）；兩者都內建 type stripping，不受影響。先前經 Volta 的 `pnpm.exe` 時同樣不受 repo 控制。

## Migration Plan

- 合併後，這台機器的主 repo 不需任何操作（D6）。
- 其他在本 change 之前取出的 Windows clone，依 root `CLAUDE.md`「Windows 開發機」的步驟重新取出一次。
- macOS／Linux 與 CF Workers Builds 不需操作。
- **Rollback**：revert 本 change 的 commit 即可。`.gitattributes` 移除後，已取出的 LF 檔案不會被改回 CRLF；index 內容在加入前後都相同，不需資料處理。

## Open Questions

> **coordinator 裁定（2026-12-10）**：Windows 上的 E2E 基線尚未取得（propose 當天另一個專案佔滿 CPU，webServer 逾時）；本 change 的 gate 即為基線，出現 Windows 特有失敗時由 coordinator 先記錄並回報使用者，再決定是否併入。

- Windows 上的 E2E 基線：合併前 gate 若出現 Windows 特有失敗，是否併入本 change 由 coordinator 判斷（runbook P0）。
- 後續候選（不在本 change）：pnpm 實際跑在 Node 24（runbook 教訓 35）。
- 後續候選（不在本 change，留給使用者）：WebKit 的 10 個已知失敗是否以平台條件式 skip 處理；`next dev` 在回應不存在網址後失控的成因（D11）。

> **apply 1.1 停止與 coordinator 裁定（2026-12-10）**：1.1 量到核心套件 1 failed（Context 第 11 列），與 tasks 預期的 13／36 全過不符，leader 停下回報。coordinator 裁定：
> - 擴大範圍，`packages/pickball-core/vitest.config.ts` 加 `testTimeout: 30_000`（D3b、tasks §3b）；前端的 vitest 設定不在授權範圍。
> - 5.3 的「最慢 it 超過 15 秒就停」門檻以「沒有其他負載」為前提（Scenario 的 GIVEN）；本次外部負載 100% 不符合該前提，所以本次 5.3 改為兩次皆 0 failed 即可繼續，最慢 it 超過 15 秒只照實記錄數字與 CPU 負載。任何一次有 failed 仍停下回報。delta Scenario 的 GIVEN 不改（當時的裁定；verify 第 1 輪 W1 後已修訂該 Scenario，見 D9 與「Verify 處置紀錄」）。

> **apply 1.2 查證結果（2026-12-10，`ff6ef06b`）**：①～⑤ 全部相符。① `git diff 3ce367f0 HEAD --stat -- nextjs-pickball hono-pickball packages` 無輸出；② 第 13、42、109～112 行與 design Context 相同，`hono-pickball/vitest.config.ts` 無 `testTimeout`／`hookTimeout`，root 無 `.gitattributes`；③ 後端 hook／`setConfig` 無命中；④ 18 檔（前端 17、核心 1），與 D2 表逐檔相同；⑤ `validate --strict` valid、0 WARNING（核心套件一條納入後的 artifact 重驗亦同）。`git ls-files --eol` 的 `i/lf w/lf` 為 1991 筆（propose 時 1927，差額為之後 commit 進 `main` 的 openspec 文件），非 LF 清單與 Context 第 8 列逐筆相同。

> **apply 5.3 `bad port` 與 coordinator 裁定（2026-12-10）**：5.3 第二次全套因 `bad port`（Context 第 12 列）exit 1，leader 停下回報。coordinator 裁定：視為與本 change 無關的環境性偶發，補跑第三次（29／244、0 failed 即通過）；並把成因、判斷方式與處置寫進 root `CLAUDE.md`「Windows 開發機」第五點（D7），經 C 組 Stage 1／Stage 2 補審。

> **5.8 gate 的 globalSetup 失敗與 coordinator 裁定（2026-12-10）**：gate 第一段在 globalSetup 失敗（Context 第 13 列），coordinator 裁定併入本 change。leader 查證後提出方案 A（三處皆改）與 B（只改兩處），並因 A 須改主 spec「E2E 登入夾具」本文而停下回報。coordinator 裁定採方案 A，授權以 MODIFIED 修改該條，並接受 change 層級 strict 多一則「本文過長」的 WARNING（D9、D10）。C 組補審 Stage 2 的兩點 non-blocking 一併裁定採納：W1 的 Scenario 補「未計入的那一次，已執行的測試仍須 0 failed、沒有 `Test timed out`」，核心套件 `CLAUDE.md` 新行補句號。

> **5.8 gate 結果與 coordinator 裁定（2026-12-10）**：§4b 之後的全瀏覽器 gate（HEAD `164a172f`）量到 Context 第 14～17 列；失敗分為負載、Windows 版 WebKit 特有、環境偶發三類，沒有本 change 的迴歸。裁定 WebKit 的 10 個不修、記為 Windows 上的已知失敗，只把已驗證的事實寫進 root `CLAUDE.md` 第七點「E2E」，不改 `playwright.config.ts`、spec 檔與產品程式（D11、tasks §4c、5.8）。

## Verify 處置紀錄

### 第 1 輪（2026-12-10，對象 `4d99aa5c`）：CRITICAL 0／WARNING 2／SUGGESTION 4

全部處理。artifact 修訂為 commit `6b0a3ab5`；S4 的文件改動為 commit `23f9098e`，經 C 組 Stage 1（sonnet）、Stage 2（opus）補審皆 APPROVED，Stage 2 的 non-blocking 意見中兩點於 `9e380557` 修正（D7 理由的「兩處」、5.10 漏列 `preflight-script`），其餘見 tasks 4.3 紀錄。

| 編號 | 問題摘要 | 處置 | 改動檔 |
|---|---|---|---|
| W1 | 後端 Scenario「後端單元測試在較慢的開發機上連跑兩次全數通過」的 GIVEN（沒有其他重負載）與 THEN（兩次皆 0 failed），與 5.3 的實際經過不符，也與 root `CLAUDE.md` 的 `bad port` 一點（重跑即可）矛盾 | 依 coordinator 裁定修訂該 Scenario 的 GIVEN／WHEN／THEN／驗收，標題與 Requirement 本文不動（D9）。依修訂後 Scenario，5.3 第一、三次計入 | delta、design（Goals、D8 表、D9、Open Questions）、tasks 5.3／5.7、test-plan、proposal、environment |
| W2 | tasks 5.10 封存後的預期數字（Requirement 31、Scenario 80）是 propose 時 delta 4 條的值，已過時 | 改以「封存前主 spec 實測值＋本 delta 條數」表述，verify 第 1 輪時為 27＋5＝32、71＋11＝82；註明若其他含 `dev-workflow` delta 的 change 先封存，基數以當時實測為準 | tasks 5.10、environment |
| S1 | test-plan 檔頭「四項改動」「這兩項」、D8 Rationale「前兩項」、design 開頭「三類」與現況不符 | 改為與現況一致：test-plan 改為「各項改動」「這三項」並列出三份 `CLAUDE.md`；D8 改為「前三項」並列名；design 開頭列出三類基線失敗與 apply 期間的核心套件逾時、`bad port` | test-plan、design |
| S2 | D9 兩處「第五條」指涉不明 | 改為「核心套件那一條」 | design |
| S3 | overview 前後對照標題的「閒置」與實況不符 | 改為「Before 的後端數字為閒置時取得；After 皆在外部負載 100% 下取得」 | overview |
| S4 | `packages/pickball-core/CLAUDE.md` 沒有記載核心套件的逾時規則 | 採納、納入本 change：D7 第 3 項、tasks 4.3；delta「Windows 開發環境的注意事項記載於 CLAUDE.md」加一句並把 Scenario 改為三份文件（本文 435 字） | `packages/pickball-core/CLAUDE.md`、delta、design（D7、D9、其他改動檔）、proposal、overview、tasks、test-plan、environment、execution-plan |

**範圍擴大（5.8 gate，2026-12-10）**：本輪處置期間，coordinator 的 5.8 gate 第一段在 globalSetup 失敗（Context 第 13 列），裁定併入本 change：
- 採方案 A（D10），並授權以 MODIFIED 修改主 spec「E2E 登入夾具」，接受 change 層級 strict 多一則 WARNING（D9）。
- 新增 ADDED「測試工具啟動子程序的方式須可在 Windows 執行」與 root `CLAUDE.md` 第六點。
- C 組補審 Stage 2 的兩點經 coordinator 裁定採納：W1 的 Scenario 補「未計入的那一次，已執行的測試仍須 0 failed、沒有 `Test timed out`」（tasks 5.3）；核心套件 `CLAUDE.md` 新行補句號（tasks 4.4）。
- 實作與驗證見 tasks 4.4 與 §4b 的紀錄。

### 第 2 輪（2026-12-10，對象 `5c011c32`）：CRITICAL 0／WARNING 0／SUGGESTION 3

第 1 輪的 W1、W2、S1～S4 經 coordinator 確認處理乾淨。3 項 suggestion 由 leader 親自修訂 artifact，一個 commit 處理（`docs(openspec): windows-test-compat 依 verify 第 2 輪處理 3 項 suggestion`；本輪只動本 change 的 artifact，未執行重負載指令）。

| 編號 | 問題摘要 | 處置 | 改動檔 |
|---|---|---|---|
| S1 | 範圍擴大到 D10 後，幾處敘述沒跟上 | proposal 的 Why 補第五項（5.8 gate 的 E2E 子程序），TDD 段補 D10；overview 的 Before／After 補 E2E setup 一列；execution-plan 的「沒有 TDD 的 RED」補 D 組，C 組檢查項改為六點（第六點屬 D 組）；tasks §5 的 Depends on 改為「§4、§4b」 | proposal、overview、execution-plan、tasks |
| S2 | 5.1 的全套 lint 紀錄早於 §4b 的程式改動 | tasks 5.1 補記 §4b 之後實際重跑的項目（tsc、hono typecheck、兩個 helper 的逐檔 eslint 0 errors／0 warnings），全套 `pnpm lint` 尚未重跑、留「coordinator 補跑：待填」；並寫明 5.2～5.4 不重跑的理由（已以 `nextjs-pickball/vitest.config.ts` 的 `exclude` 與 `git grep` 確認） | tasks |
| S3 | tasks 紀錄的可讀性 | 5.7 最後一點標明為第一次收尾（HEAD `4d99aa5c`）；5.10 改為「本 delta 的 ADDED Scenario 數」 | tasks |

### 第 3 輪（2026-12-10，對象 `d553b492`）：CRITICAL 0／WARNING 0／SUGGESTION 1

第 2 輪的 3 項經 coordinator 確認處理乾淨。S1 由 leader 修訂 artifact，與本輪紀錄合為一個 commit（`docs(openspec): windows-test-compat 依 verify 第 3 輪修正 overview 負載說明並記錄結果`；未執行重負載指令）。S1 為單行措辭修正，修正後由 coordinator 以 diff 確認，不另跑第 4 輪。

| 編號 | 問題摘要 | 處置 | 改動檔 |
|---|---|---|---|
| S1 | overview 前後對照的標頭寫「After 皆在外部負載 100% 下取得」，但同區塊的 `e2e gate` 列是外部負載結束後量的（`video-studio` 於 20:05 停止；4b.6 的兩個冒煙在 19:54，仍在負載期間） | 標頭改為「After 的單元測試與冒煙在外部負載 100% 下取得，e2e gate 在外部負載結束後取得」。其他 artifact 中「在外部負載 100% 下取得」的句子（design D3b 兩處、environment 的 apply 1.1 實測）都只講核心套件測試，不涵蓋 gate，未改；本節第 1 輪 S3 列的原文為歷史紀錄，保留 | overview |
