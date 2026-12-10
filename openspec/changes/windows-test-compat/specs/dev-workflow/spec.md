## ADDED Requirements

### Requirement: 單元測試不依賴作業系統的路徑分隔符

測試以 `node:path` 組出的路徑（`join`、`relative`、`resolve` 等的回傳值），若要與字串字面量、以 `/` 分隔的前綴或 regex 比對，SHALL 先把分隔符正規化為 `/` 再比對；SHALL NOT 改把期望值寫成依平台組出的路徑。只用來讀檔、或只出現在失敗訊息中的路徑不在此限。

`nextjs-pickball/components/guide/client-data-imports.test.ts` 列出的掃描檔路徑與換算後的匯入路徑 SHALL 以 `/` 分隔，使「目錄列例外」的比對與「以相對路徑匯入指南資料模組」的判定，在 Windows 與 macOS 上結果相同。

#### Scenario: 指南資料匯入守門在 Windows 上通過

- **GIVEN** Windows 開發機，repo 以 LF 取出
- **WHEN** 執行 `pnpm --filter ./nextjs-pickball test --run components/guide/client-data-imports.test.ts`
- **THEN** 測試通過，違規清單恰為 `components/guide/TocBar.tsx` 匯入 `@/data/guide/tocItems` 與 `@/data/guide/tocItems.en` 兩筆
- **驗收**：`nextjs-pickball/components/guide/client-data-imports.test.ts`，it 名稱「client 元件不匯入指南資料模組（目錄列除外）」

#### Scenario: 路徑換算結果以正斜線分隔

- **WHEN** 檢查 `nextjs-pickball/components/guide/client-data-imports.test.ts` 列出掃描檔與換算相對路徑匯入的兩處
- **THEN** 兩處的回傳值在 Windows 上也不含 `\`；相對路徑指向指南資料目錄時，以 `data/guide/` 前綴判定為違規
- **驗收**：程式碼審查（Stage 1、Stage 2 逐行核對）

#### Scenario: 前端單元測試在 Windows 上全數通過

- **GIVEN** Windows 開發機，repo 以 LF 取出
- **WHEN** 執行 `pnpm --filter ./nextjs-pickball test --run`
- **THEN** 0 failed，測試檔數與測試數與修改前相同
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: 後端測試的逾時上限須涵蓋較慢的開發機

`hono-pickball/vitest.config.ts` 的 `test.testTimeout` SHALL 為 30 秒（`30_000`）。理由：在 workerd 中逐路由驗證的 it，在四核筆電（i5-8300H）閒置時最慢約 5.3 秒，有其他負載時更慢；vitest 預設的 5 秒會造成與產品行為無關的逾時失敗。

逾時上限 SHALL 只在設定層設定一次：
- `hono-pickball/test/**` SHALL NOT 以 `vi.setConfig` 或 it 的逾時參數另設上限。
- SHALL NOT 為了縮短耗時而拆分或改名既有 it。

`hookTimeout` 維持 vitest 預設。後端測試沒有 `beforeAll`、`beforeEach`、`afterAll`、`afterEach`；`setupFiles` 指定的 `test/apply-migrations.ts` 是以模組匯入執行，不受 `hookTimeout` 約束。

#### Scenario: 後端單元測試在較慢的開發機上連跑兩次全數通過

- **GIVEN** Windows 開發機（i5-8300H 四核），本 repo 沒有其他重負載指令同時執行
- **WHEN** 以 `pnpm test:api --run --reporter=verbose` 前景連跑兩次；若某次因 pool 啟動失敗（如 `bad port`）使測試檔整檔未執行，該次不計入，照實記錄後補跑；未計入的那一次，已執行的測試仍須 0 failed、沒有 `Test timed out`
- **THEN** 計入的兩次皆 29 個測試檔全數執行、0 failed，沒有任何 it 因逾時失敗，測試檔數與測試數與修改前相同
- **驗收**：tasks.md 指令驗收紀錄（記錄每一次的 Duration 與最慢 it 的耗時，含未計入的那一次）

#### Scenario: 逾時上限只在設定層設定一次

- **WHEN** 執行 `git grep -n -E "testTimeout|hookTimeout|setConfig" -- hono-pickball/vitest.config.ts hono-pickball/test`
- **THEN** 恰一筆命中，為 `hono-pickball/vitest.config.ts` 的 `testTimeout: 30_000`；`hono-pickball/test/` 沒有任何命中
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: 核心套件測試的逾時上限與後端一致

`packages/pickball-core/vitest.config.ts` 的 `test.testTimeout` SHALL 為 30 秒（`30_000`），與後端相同。理由：`test/module-boundary.test.ts` 在單一 it 內逐一動態匯入全部核心模組；2026-12-10 在四核筆電（i5-8300H）外部負載 100% 時，該 it 耗時 9615 ms，超過 vitest 預設的 5 秒而逾時失敗，與產品行為無關。

逾時上限 SHALL 只在設定層設定一次：
- `packages/pickball-core/test/**` SHALL NOT 以 `vi.setConfig` 或 it 的逾時參數另設上限。
- SHALL NOT 為了縮短耗時而拆分或改名既有 it。

#### Scenario: 核心套件單元測試全數通過

- **GIVEN** Windows 開發機（i5-8300H 四核）
- **WHEN** 執行 `pnpm --filter ./packages/pickball-core test --run`
- **THEN** 13 個測試檔、36 個測試全數通過，0 failed，沒有任何 it 因逾時失敗
- **驗收**：tasks.md 指令驗收紀錄（記錄最慢 it 的耗時與當下 CPU 負載）

#### Scenario: 核心套件的逾時上限只在設定層設定一次

- **WHEN** 執行 `git grep -n -E "testTimeout|hookTimeout|setConfig" -- packages/pickball-core/vitest.config.ts packages/pickball-core/test`
- **THEN** 恰一筆命中，為 `packages/pickball-core/vitest.config.ts` 的 `testTimeout: 30_000`；`packages/pickball-core/test/` 沒有任何命中
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: repo 內的文字檔一律以 LF 取出

repo root SHALL 有 `.gitattributes`，以 `* text=auto eol=lf` 讓 git 判定為文字的檔案，不論作業系統與 `core.autocrlf` 設定，都以 LF 取出、以 LF 存入 index。圖片與字型副檔名 SHALL 標為 `binary`。

讀原始碼的守門測試（剝註解、逐行比對等）因此只需處理 LF，SHALL NOT 各自改寫成容忍 CRLF。加入 `.gitattributes` SHALL NOT 改動 index 內任何既有檔案的內容。

#### Scenario: 新的 Windows clone 以 LF 取出

- **GIVEN** clone 時 `core.autocrlf=true`（Git for Windows 系統層的安裝預設）
- **WHEN** 以 `git clone -c core.autocrlf=true` 把含 `.gitattributes` 的分支 clone 到 repo 外的暫存目錄
- **THEN** 該 clone 的 `git ls-files --eol` 沒有任何 `w/crlf`
- **驗收**：tasks.md 指令驗收紀錄

#### Scenario: 既有的 CRLF 工作樹重新取出一次後改為 LF

- **GIVEN** 在加入 `.gitattributes` 之前以 `core.autocrlf=true` 取出的 clone，工作樹有 `w/crlf` 的檔案
- **WHEN** 切到含 `.gitattributes` 的 commit，在工作樹乾淨時執行 `git rm -r --cached -q .` 與 `git reset --hard`
- **THEN** 該 clone 的 `git ls-files --eol` 沒有任何 `w/crlf`
- **驗收**：tasks.md 指令驗收紀錄（只在 repo 外的暫存 clone 執行）

#### Scenario: 加入 .gitattributes 不改動既有檔案

- **WHEN** 加入 `.gitattributes` 後執行 `git add --renormalize .`
- **THEN** `git status --porcelain` 除了 `.gitattributes` 本身沒有任何變動
- **AND** `git ls-files --eol` 中不是 `i/lf w/lf` 的項目與加入前相同
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: Windows 開發環境的注意事項記載於 CLAUDE.md

root `CLAUDE.md`「執行環境注意」SHALL 記載 Windows 開發機的下列注意事項，且只寫已驗證的事實：
- 換行由 `.gitattributes` 固定為 LF，並附既有 CRLF 工作樹的一次性重新取出步驟。
- pnpm 指令須在 repo 內執行。
- 後端測試在較慢機器上的耗時，以及它與 `testTimeout` 的關係。
- 以 `node:path` 組出的路徑在比對前須正規化分隔符。
- 後端測試偶發 `bad port` 錯誤的成因、判斷方式與處置。
- 測試工具以子程序執行 pnpm 在 Windows 上的限制與替代作法。

`hono-pickball/CLAUDE.md`「測試慣例」SHALL 記載 `testTimeout` 的取值與理由、不在個別測試檔另設逾時的規則，以及 `hookTimeout` 維持預設的理由。`packages/pickball-core/CLAUDE.md`「測試」SHALL 記載 `testTimeout` 為 30 秒，以及不在個別測試檔另設逾時的規則。

#### Scenario: CLAUDE.md 記載 Windows 注意事項與後端逾時規則

- **WHEN** 閱讀 root `CLAUDE.md`「執行環境注意」、`hono-pickball/CLAUDE.md`「測試慣例」與 `packages/pickball-core/CLAUDE.md`「測試」
- **THEN** 第一份有上述六點；第二份有 `testTimeout` 30 秒的理由、不得逐檔另設逾時的規則與 `hookTimeout` 維持預設的理由；第三份有 `testTimeout` 30 秒與不得逐檔另設逾時的規則
- **驗收**：Stage 1 Reviewer 逐點核對，並以 `git grep -n "testTimeout" -- CLAUDE.md hono-pickball/CLAUDE.md packages/pickball-core/CLAUDE.md` 確認三檔皆有命中

### Requirement: 測試工具啟動子程序的方式須可在 Windows 執行

seed 腳本與 E2E helper 以子程序執行 wrangler 或 Node 腳本時，SHALL 以 `execFileSync(process.execPath, [<JS 進入點>, ...參數])` 啟動，工作目錄為 `hono-pickball`，SQL 與路徑只放在參數陣列。SHALL NOT 以 `pnpm` 為執行檔名（Windows 不經 shell 只找 `.exe`，Volta 的 shim 又會把自身目錄從子程序 PATH 移除），也 SHALL NOT 用 `shell: true` 或 `execSync`。

適用 `hono-pickball/scripts/seed-test-account.ts`、`nextjs-pickball/tests/e2e/helpers/test-account.ts`（參數同 `package.json` 的 `db:migrate:local`、`db:seed:local`）與 `nextjs-pickball/tests/e2e/helpers/user-data.ts`。

#### Scenario: E2E 的 globalSetup 在 Windows 上完成 migration 與 seed

- **GIVEN** Windows 開發機，`hono-pickball/.dev.vars` 齊備，前後端 dev server 已在 `:3005`／`:8787` 執行
- **WHEN** 執行 `PLAYWRIGHT_HTML_OPEN=never pnpm --filter ./nextjs-pickball exec playwright test --project=chromium --reporter=line tests/e2e/specs/api-health.spec.ts`
- **THEN** globalSetup 完成，沒有 `spawnSync … ENOENT`，指令 exit 0
- **驗收**：tasks.md 指令驗收紀錄

#### Scenario: 清空測試帳號資料的 helper 在 Windows 上可執行

- **GIVEN** 同上
- **WHEN** 執行 `PLAYWRIGHT_HTML_OPEN=never pnpm --filter ./nextjs-pickball exec playwright test --project=user-data --reporter=line tests/e2e/user-data/scoreboard-sync.spec.ts -g "清空使用者資料後仍為登入態且雲端為初始比分"`
- **THEN** 該 test passed（`beforeEach` 與 test 本體各呼叫一次 `clearTestAccountUserData()`），指令 exit 0
- **驗收**：tasks.md 指令驗收紀錄

#### Scenario: 子程序不經 pnpm 與 shell 啟動

- **WHEN** 執行 `git grep -n -E '"pnpm"|shell:|execSync\(' -- hono-pickball/scripts nextjs-pickball/tests/e2e/helpers`
- **THEN** 沒有任何命中；三個檔案內每一個 `execFileSync` 的第一個參數皆為 `process.execPath`，wrangler 的進入點為 `hono-pickball/node_modules/wrangler/bin/wrangler.js`
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: Windows 上執行 E2E 的注意事項記載於 CLAUDE.md

root `CLAUDE.md`「執行環境注意」的「Windows 開發機」條目 SHALL 有一點「E2E」，只寫已驗證的事實，記載下列五項：
- 四核機器上 Playwright 預設 workers（邏輯核心數的一半）太多而大量逾時，以 `--workers=2` 執行。
- Playwright 附的 Windows 版 WebKit 在 client 端換頁時 renderer crash：列出在 `webkit`、`mobile-safari` 兩個 project 為已知失敗的 5 個測試，註明不是產品錯誤、macOS 不受影響、不得為此改產品或測試。
- 請求不存在的網址後 `next dev` 持續吃 CPU（註明是否只發生在 Windows 尚未驗證），所以請求不存在網址的測試排到最後以 `--workers=1` 跑，跑過後下一輪前先重啟 dev server，強制結束後重啟前清 `.next`。
- 非互動執行設 `PLAYWRIGHT_HTML_OPEN=never`。
- globalSetup 的 seed 偶發 `fetch failed`，重跑即可。

#### Scenario: CLAUDE.md 記載 Windows 上執行 E2E 的注意事項

- **WHEN** 閱讀 root `CLAUDE.md`「執行環境注意」的「Windows 開發機」條目
- **THEN** 有「E2E」一點，含上述五項；WebKit 的 5 個已知失敗以檔名與行號列出
- **驗收**：Reviewer 逐項核對，並以 `git grep -n -E "workers=2|mobile-safari|PLAYWRIGHT_HTML_OPEN=never|\.next" -- CLAUDE.md` 確認四個字樣皆有命中

## MODIFIED Requirements

### Requirement: E2E 登入夾具

`nextjs-pickball/playwright.config.ts` SHALL 設定 `globalSetup: "./tests/e2e/global-setup.ts"`。Playwright 先啟動 `webServer`
再執行 `globalSetup`，因此 setup 內可以呼叫前端 origin。`global-setup.ts` MUST：

1. 以 B2 的 `tests/e2e/helpers/test-account.ts` 讀取測試帳密（`readTestAccount()`，或需要列出缺少的變數名稱時用 `readTestAccountResult()`）；缺帳密時，
   刪除舊的 storage state 檔（若存在）、以 `console.warn` 說明缺少的變數後直接結束，SHALL NOT 讓整個 E2E 失敗——既有訪客 E2E 不依賴登入。
2. 否則呼叫 `ensureTestAccountSeeded()`（本機 migration＋seed），再以 Playwright `request.newContext({ baseURL: "http://localhost:3005" })`
   帶 `Origin: http://localhost:3005` 對 `/api/auth/sign-in/email` 登入，成功後 `storageState({ path: "tests/e2e/.auth/test-account.json" })`。
   登入失敗 MUST throw（帳密齊備卻登不進去是真問題，不得吞掉）。

既有五個瀏覽器 project（`chromium`、`firefox`、`webkit`、`mobile-chrome`、`mobile-safari`）的 `use` SHALL NOT 設定 `storageState`——既有 E2E 一律維持訪客。需要登入態的 spec SHALL 以
`test.use({ storageState: "tests/e2e/.auth/test-account.json" })` 取用；需要「獨立 session」的情境（登入流程、登出）SHALL 以全新 context 走登入頁，
SHALL NOT 對共用 storage state 的 session 執行登出（會讓其他使用該 state 的測試失效）。

需要登入態或測試帳密的 spec 在 storage state 檔不存在時 MUST `test.skip` 並在原因中寫明「需要 hono-pickball/.dev.vars 的 TEST_ACCOUNT_* 與 ENVIRONMENT=development」。
change 的驗收執行時 `.dev.vars` MUST 齊備，skip 不算通過。

`nextjs-pickball/.gitignore` MUST 含 `/tests/e2e/.auth/`（storage state 內含 session token）。

**使用者資料 E2E**（D6；自 `scoreboard-backend` 起）：會讀寫雲端使用者資料的 spec SHALL 放在 `nextjs-pickball/tests/e2e/user-data/`，
並只由第六個 project `user-data` 執行：該 project MUST 設定 `testDir: "./tests/e2e/user-data"`、`workers: 1`、`fullyParallel: false`、
`use: { ...devices["Desktop Chrome"] }`（不在 project 層設定 `storageState`，spec 仍以 `test.use` 取用）。
所有使用者資料 spec 共用同一個測試帳號，`workers: 1` 讓它們在任何執行方式下（含 `pnpm test:e2e` 的預設平行）都不會同時改同一份資料；
既有五個 project 的 `testDir` 沿用 top-level 的 `./tests/e2e/specs`，因此**不需要也 SHALL NOT** 為此修改既有 project 的設定。

`nextjs-pickball/tests/e2e/helpers/user-data.ts` SHALL 匯出 `clearTestAccountUserData()`：以
`process.execPath` 執行 `hono-pickball/node_modules/wrangler/bin/wrangler.js`（參數 `d1 execute DB --local --env local --command <SQL>`，SQL 為單一參數；工作目錄為 `hono-pickball`；不經 pnpm 與 shell）刪除
`@pickball/core/api/user-data-tables` 的 `USER_DATA_TABLES` 中、`user_id` 屬於測試帳號（以 `.dev.vars` 的 email 經子查詢 `SELECT id FROM user WHERE email = ...` 取得）的所有列。
它 SHALL NOT 刪除 `user`、`session`、`account`、`verification` 的任何列——刪 user 會 cascade 刪除 session，讓 globalSetup 存下的 storage state 失效；
SHALL NOT 新增任何 reset API。email 放進 SQL 字串前 MUST 跳脫單引號。每個使用者資料 spec MUST 在 `test.beforeEach` 呼叫它，使每個 test 從空的雲端資料開始。

#### Scenario: 帳密齊備時產生 storage state

- **GIVEN** `.dev.vars` 齊備
- **WHEN** 執行任一 E2E（例：`pnpm --filter ./nextjs-pickball exec playwright test --workers=1 tests/e2e/specs/auth-session.spec.ts`）
- **THEN** `nextjs-pickball/tests/e2e/.auth/test-account.json` 存在且含一個名稱以 `better-auth.session_token` 結尾的 cookie；`git status --porcelain` 不列出該檔
- **驗收**：tasks.md 指令驗收 C3 的實測紀錄

#### Scenario: 缺帳密時既有 E2E 照常執行、登入 spec 明確 skip

- **GIVEN** 暫時移除 `.dev.vars`
- **WHEN** 執行 `pnpm --filter ./nextjs-pickball exec playwright test --workers=1 tests/e2e/specs/api-health.spec.ts tests/e2e/specs/auth-session.spec.ts`
- **THEN** `api-health.spec.ts` 照常通過；`auth-session.spec.ts` 全數 skipped 且 skip 原因含「TEST_ACCOUNT_」；指令 exit 0
- **驗收**：tasks.md 指令驗收 C4 的實測紀錄

#### Scenario: 既有 project 維持訪客

- **WHEN** 檢查 `nextjs-pickball/playwright.config.ts`
- **THEN** 既有五個瀏覽器 project 的 `use` 皆不含 `storageState`、皆未設定 `testDir`，top-level `use` 亦不含 `storageState`；`user-data` project 的 `use` 亦不含 `storageState`
- **驗收**：tasks.md 指令驗收 C5（閱讀紀錄）

#### Scenario: 使用者資料 spec 只在 user-data project 執行

- **WHEN** 執行 `pnpm --filter ./nextjs-pickball exec playwright test --list`
- **THEN** `tests/e2e/user-data/` 下的 test 只出現在 `[user-data]`；`[user-data]` 沒有 `tests/e2e/specs/` 下的 test；既有五個 project 的 test 數與本 change 前相同（另加本 change 新增的訪客 spec）
- **驗收**：tasks.md 指令驗收的 `--list` 紀錄

#### Scenario: 清空使用者資料不影響登入態

- **GIVEN** `.dev.vars` 齊備、storage state 已由 globalSetup 產生，測試帳號已有雲端計分板資料
- **WHEN** 呼叫 `clearTestAccountUserData()` 後以 storage state 開啟 `/scoreboard`
- **THEN** 計分板為初始比分（雲端資料已清空）且 `data-sync-status` 為 `synced`（session 仍有效，未退回本機模式）
- **驗收**：`nextjs-pickball/tests/e2e/user-data/scoreboard-sync.spec.ts`，test 名稱「清空使用者資料後仍為登入態且雲端為初始比分」
