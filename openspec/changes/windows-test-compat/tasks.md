# Tasks: windows-test-compat

> **TDD 分層（design D8）——本 change 沒有 TDD 的 RED**：
> - **環境性紅燈的修正（非 TDD）**：§2 前端路徑、§3 後端逾時、§3b 核心套件逾時（apply 1.1 後經 coordinator 裁定納入）、§4b E2E 子程序（5.8 gate 後經 coordinator 裁定納入）。失敗早已存在，是 Windows 環境造成的；修的是既有測試與測試設定本身。task 沿用 `RED`／`GREEN` 前綴只為了讓 apply 解析勾選：`RED` 一律指「實跑並記錄修改前的實際結果」，`GREEN` 一律指「修改並記錄修改後的通過數字」。**不得把它們稱為 TDD 的紅燈／綠燈。**
> - **不適用 TDD**：§4 的 `.gitattributes` 與文件，以及 §4c 的文件。
> - **SHALL NOT 以暫改斷言、縮短逾時、改回 CRLF、暫時改實作再改回等 mutation 方式製造或宣稱紅燈。** 單檔重跑若沒有重現逾時，照實記錄，不得為了看到紅燈而反覆重跑。
>
> **逐 task 一個 commit**：§2、§3 用 `test:`，§4b 的程式用 `fix:`，`.gitattributes` 用 `chore:`，文件用 `docs:`，紀錄用 `chore:`；REFACTOR 為 skipped 時不 commit。commit 不加任何 footer。
>
> **實作期間不執行 E2E**（使用者指示）：leader 與所有 subagent 都不跑 `playwright test`，只做 `pnpm --filter ./nextjs-pickball exec playwright test --list` 載入檢查。E2E 由 coordinator 在合併前 gate 一次跑（5.8），兼作 Windows 上的 E2E 基線。**唯一例外**：4b.6 的兩個冒煙由 coordinator 授權；dev server 由 coordinator 開著，leader 不得停止或另起，沒在跑就停下回報。
>
> **指令位置**：一律在 repo 內執行，`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && <指令>`，在同一個 shell 呼叫內。在 repo 外的 cwd 執行 pnpm 會被 corepack 換成 12.9.1 而失敗。
> **單檔測試**：`pnpm --filter ./nextjs-pickball test --run <path>`、`pnpm --filter ./hono-pickball test --run <path>`（`--run` 前不可加 `--`）。
> **重負載**（全套單元測試、全套 lint、build、dev server、E2E）：一次只跑一個、前景執行；單檔 vitest 不算。§5 的全套測試由 leader 執行，**執行前先向 coordinator 確認沒有其他重負載正在跑**（例如 E2E），否則逾時數字無效。
>
> **標註**：`環境性紅燈的修正（非 TDD）`、`regression guard`、`不適用 TDD`、`驗收（指令）`、`E2E 驗收（合併前 gate）`。
>
> **範圍**：見 proposal Impact（修改 9 檔、新增 1 檔）。**不新增或升級任何相依**、無 migration、不改產品程式碼、不改 git 設定、禁止任何遠端 CF 操作、**不 push**。
>
> **授權改動的既有測試**：恰為 design「既有測試檔變動清單」五列（`nextjs-pickball/components/guide/client-data-imports.test.ts`、`hono-pickball/vitest.config.ts`、`packages/pickball-core/vitest.config.ts`，以及 5.8 gate 後納入的 `nextjs-pickball/tests/e2e/helpers/test-account.ts`、`nextjs-pickball/tests/e2e/helpers/user-data.ts`）。其他測試檔零修改，test／it 名稱一律不得修改。
> **授權改動的主 spec**：不直接編輯主 spec。`dev-workflow`「E2E 登入夾具」經 coordinator 授權以 delta MODIFIED 修改（5.8 gate 後，design D9／D10），於 archive 時同步。

## 1. 對齊與查證（leader，不寫程式碼）

- [x] 1.1 驗收（指令）：建立基線並回填 environment.md「Verification」。
  - 確認：分支為 `change/windows-test-compat`；`git status --porcelain` 為空；`git config core.autocrlf` 為 `false`、`git config core.eol` 為 `lf`；`pnpm install` 後 porcelain 仍為空。
  - 依序執行（一次一個、前景）並記錄：
    - `pnpm -r exec tsc --noEmit`、`pnpm --filter ./hono-pickball typecheck`、`pnpm --filter ./packages/pickball-core typecheck`（exit code）
    - `pnpm lint`（errors／warnings，基線 0／3）
    - `pnpm --filter ./packages/pickball-core test --run`（基線 13／36）
    - `pnpm --filter ./nextjs-pickball exec playwright test --list`（基線 `Total: 1144 tests in 53 files`）
  - `git ls-files --eol`：記錄 `i/lf w/lf` 筆數（預期 1927），以及**不是** `i/lf w/lf` 的完整清單（預期 7 筆 `i/none`、7 筆 symlink，見 design Context 第 8 列）。
  - 前端與後端全套**不在此重跑**：依 1.2 ①，沿用 runbook 起點基線的修改前數字（前端 259／1620、1 failed；後端 29／244、3～6 failed）。
  - 回填 environment.md（含 `git rev-parse HEAD` 的完整 SHA），commit（`chore:`）。
  - **紀錄**（2026-12-10，HEAD `ff6ef06b`，外部負載 100%）：tsc 三段 exit 0；lint 0／3；`--list` 1144／53；`git ls-files --eol` 1991 筆 `i/lf w/lf`，非 LF 清單 14 筆與 design Context 第 8 列相同。核心套件 **1 failed（逾時，外部負載 100%）／35 passed**（`module-boundary.test.ts` 9615 ms）；runbook 起點基線在較低負載時為 13／36 全過。leader 首次在此停下回報，coordinator 裁定擴大範圍（design D3b、§3b），artifact 已於 `07827c5a` 修訂。細節見 environment.md「apply 1.1 實測」。
- [x] 1.2 驗收（指令）：**對齊 main 並重新查證**。
  - ① `git diff 3ce367f0 HEAD --stat -- nextjs-pickball hono-pickball packages` 無輸出：runbook 起點基線量測後，三個 workspace 沒有改動，修改前的全套數字可沿用。
  - ② design Context 仍成立：
    - `client-data-imports.test.ts` 第 13 行為 `const relativePath = join(directory, entry.name);`，第 42 行為 `return relative(process.cwd(), resolve(...))`，第 109～112 行為期望 `components/guide/TocBar.tsx` 兩筆的 `toEqual`。
    - `hono-pickball/vitest.config.ts` 的 `test` 區塊沒有 `testTimeout`／`hookTimeout`。
    - root 沒有 `.gitattributes`。
  - ③ `git grep -n -E "before(All|Each)|after(All|Each)|setConfig" -- hono-pickball/test` 無輸出（design D4 的前提）。
  - ④ `git grep -l -E "from \"(node:)?path\"" -- "*.test.ts" "*.test.tsx"` 的清單與 design D2 表中的測試檔相同（18 檔：前端 17、核心 1）。
  - ⑤ `DO_NOT_TRACK=1 openspec validate windows-test-compat --strict` valid、0 WARNING。
  - 任一項不符：停下回報 coordinator，不得自行改寫 design 或 delta。結果記入 design.md Open Questions，commit（`docs:`）。
  - **紀錄**（2026-12-10）：①～⑤ 全部相符（①無輸出；②行號 13／42／109～112 與 design 相同，後端設定無逾時、root 無 `.gitattributes`；③無輸出；④ 18 檔與 D2 表逐檔相同；⑤ valid、0 WARNING）。詳見 design.md Open Questions「apply 1.2 查證結果」。

## 2. 前端路徑正規化（A 組，dev-workflow「單元測試不依賴作業系統的路徑分隔符」）

Depends on: §1

- [x] 2.1 RED（環境性紅燈，非 TDD）：記錄修改前的實際失敗。不寫新測試、不改任何檔案、不 commit。
  - 執行 `pnpm --filter ./nextjs-pickball test --run components/guide/client-data-imports.test.ts`。
  - **預期** `Tests 1 failed (1)`，diff 為期望 `"file": "components/guide/TocBar.tsx"`、實得 `"file": "components\\guide\\TocBar.tsx"`（design Context 第 1 列）。
  - 照實記下 failed／passed 數與 diff 摘要（由 leader 寫入本 task 紀錄）。結果與預期不同時停下回報。
  - **紀錄**（Implementer A 實跑一次，外部負載 100%）：`Test Files 1 failed (1)`、`Tests 1 failed (1)`，Duration 33.54s，exit 1。`AssertionError: expected [ { …(2) }, { …(2) } ] to deeply equal [ { …(2) }, { …(2) } ]`；diff 兩筆皆為期望 `"file": "components/guide/TocBar.tsx"`、實得 `"file": "components\\guide\\TocBar.tsx"`（`source` 為 `@/data/guide/tocItems`、`@/data/guide/tocItems.en`）。與預期相符。這是環境性紅燈，不是 TDD 的 RED。
- [x] 2.2 GREEN（環境性紅燈的修正，非 TDD）：依 design D1 修改 `nextjs-pickball/components/guide/client-data-imports.test.ts`。
  - `node:path` 匯入加 `sep`。
  - 新增 `toPosixPath(filePath: string): string`（`filePath.split(sep).join("/")`，附一行繁體中文註解說明原因）。
  - 第 13 行的 `join(...)` 與第 42 行 `relative(...)` 的回傳值改經 `toPosixPath`。
  - 期望值、it 名稱、掃描範圍、斷言不動。
  - 驗收：
    - 「指南資料匯入守門在 Windows 上通過」：2.1 的同一指令為 `Tests 1 passed (1)`。
    - 「路徑換算結果以正斜線分隔」：`git diff main -- nextjs-pickball/components/guide/client-data-imports.test.ts` 只有 D1 的三處。
    - `pnpm -r exec tsc --noEmit` exit 0；該檔 ESLint 0 errors。
  - commit（`test:`）。
  - **紀錄**：commit `e255e3b9`。同指令 `Test Files 1 passed (1)`、`Tests 1 passed (1)`，Duration 6.53s。`git diff main -- <該檔>` 為 +8／-3，只有 D1 三處（匯入加 `sep`；新增 `toPosixPath` 附一行繁中註解；第 13、42 行回傳值經 `toPosixPath`）。`pnpm -r exec tsc --noEmit` exit 0（約 82 秒）；`eslint components/guide/client-data-imports.test.ts` 0 errors；`--list` 1144／53。註：Implementer 編輯時 PostToolUse 的逐檔 ESLint hook 回報 `Can't spawn program … corepack`（subagent 的 PATH 找不到 corepack），hook 未實際執行，改以手動 ESLint 驗證。
  - **審查**：Stage 1（sonnet）APPROVED；Stage 2（opus）APPROVED，無 blocking／non-blocking 項目（另於本機 Windows 實測：未正規化時相對路徑換算為 `data\\guide\\tocItems`，正規化後為 `data/guide/tocItems` 並被前綴判定為違規，Context 第 2 列的漏判已修）。
- [x] 2.3 REFACTOR：對照 `i18n/hardcodedHan.test.ts` 的同型寫法，檢查命名與註解是否一致；有改動則 2.2 的驗收重跑並 commit（`refactor:`），無壞味道註記 skipped（不得抽共用 helper，design D1）。
  - **紀錄**：skipped。寫法與 `hardcodedHan.test.ts` 第 114 行 `split(sep).join("/")` 一致，註解沿用本檔 `/** … */` 格式，無壞味道，不 commit。

## 3. 後端逾時上限（B 組，dev-workflow「後端測試的逾時上限須涵蓋較慢的開發機」）

Depends on: §2

- [x] 3.1 RED（環境性紅燈，非 TDD）：記錄修改前的實際結果。不改任何檔案、不 commit。
  - 確認沒有其他重負載正在執行後，**只跑一次** `pnpm --filter ./hono-pickball test --run test/expected-user-guard.test.ts --reporter=verbose`。
  - 照實記錄 failed／passed 數、各 it 耗時與失敗訊息原文（逾時時為 vitest 的 `Test timed out in 5000ms` 類訊息）。
  - 單檔若因負載較輕而全數通過，照實記錄「單檔通過」，修改前證據以 runbook 起點基線的全套實測為準（`expected-user-guard.test.ts` 3 failed：5327／5088／5027 ms）。**不得反覆重跑到紅為止**（design D8）。
  - **紀錄**（Implementer B 實跑一次；跑前 CPU 100%、video-studio process 21 個，跑後 100%、25 個）：`Test Files 1 failed (1)`、`Tests 3 failed | 3 passed (6)`，Duration 77.87s。失敗 3 個皆為 `Error: Test timed out in 5000ms.`：「每條使用者資料路由在預期帳號與 session 不符時皆回 401 ACCOUNT_MISMATCH 且資料不變」5091 ms、「缺少或空白的預期帳號標頭使使用者資料路由回 401 ACCOUNT_MISMATCH 且資料不變」5054 ms、「未登入回 UNAUTHORIZED、停用回 404，皆優先於帳號守衛」5029 ms。通過 3 個：1731 ms、2259 ms、4 ms。單檔即重現逾時（環境性紅燈，不是 TDD 的 RED）。
- [x] 3.2 GREEN（環境性紅燈的修正，非 TDD）：依 design D3，在 `hono-pickball/vitest.config.ts` 的 `test` 區塊（`setupFiles` 之後、`globals` 註解之前）加入兩行註解與 `testTimeout: 30_000,`（2 空白縮排）；不加 `hookTimeout`（design D4）。
  - 驗收：
    - 3.1 的同一指令全數通過，記錄各 it 耗時。
    - 「逾時上限只在設定層設定一次」：`git grep -n -E "testTimeout|hookTimeout|setConfig" -- hono-pickball/vitest.config.ts hono-pickball/test` 恰一筆。
    - `pnpm -r exec tsc --noEmit` 與 `pnpm --filter ./hono-pickball typecheck` exit 0。
  - commit（`test:`）。
  - **紀錄**：commit `4bee09d5`。同指令（CPU 100%、video-studio 25 個）`Tests 6 passed (6)`，Duration 45.99s，無逾時；各 it：9708／5049／3136／611／487／4 ms（最慢 9708 ms 未逾時，可知 30 秒上限已傳進 workerd runner）。`git grep -n -E "testTimeout|hookTimeout|setConfig" -- hono-pickball/vitest.config.ts hono-pickball/test` 恰一筆：`hono-pickball/vitest.config.ts:42:    testTimeout: 30_000,`。`pnpm -r exec tsc --noEmit`、`pnpm --filter ./hono-pickball typecheck` exit 0。diff 只有 D3 的兩行註解與 `testTimeout` 一行。
  - **審查**（B 組含 §3b，一併審）：Stage 1（sonnet）APPROVED；Stage 2（opus）見 3b.2。
- [x] 3.3 REFACTOR：檢查註解是否只寫原因、與該檔其他註解風格一致；有改動則 3.2 的驗收重跑並 commit（`refactor:`），無壞味道註記 skipped。
  - **紀錄**：skipped。註解只寫原因，與該檔既有繁中註解風格一致，不 commit。

## 3b. 核心套件逾時上限（B 組追加，dev-workflow「核心套件測試的逾時上限與後端一致」）

> apply 1.1 後經 coordinator 2026-12-10 裁定納入（design D3b、Context 第 11 列）。前端的 vitest 設定不在授權範圍。

Depends on: §3

- [x] 3b.1 RED（環境性紅燈，非 TDD）：記錄修改前的實際結果。不改任何檔案、不 commit、**不重跑**。
  - 修改前的紀錄沿用 leader 在 1.1 已實跑的那一次 `pnpm --filter ./packages/pickball-core test --run`（外部負載 100%）：`Test Files 1 failed | 12 passed (13)`、`Tests 1 failed | 35 passed (36)`；失敗為 `test/module-boundary.test.ts` 的 it「每個核心模組可在沒有瀏覽器全域的 node 環境載入」，9615 ms，`Error: Test timed out in 5000ms.`。閒置時原本通過（runbook 起點基線 13／36）。
  - **不得為了再看一次紅燈而重跑**（design D8）。
  - **紀錄**：照上列沿用，未重跑。
- [x] 3b.2 GREEN（環境性紅燈的修正，非 TDD）：依 design D3b，在 `packages/pickball-core/vitest.config.ts` 的 `test` 區塊（`include` 之後）加入兩行註解與 `testTimeout: 30_000,`（2 空白縮排）；該檔既有註解不動，不加 `hookTimeout`。
  - 驗收：
    - 「核心套件單元測試全數通過」：`pnpm --filter ./packages/pickball-core test --run` 為 13 檔／36 測試全過，記錄該 it 的耗時與當下 CPU 負載。
    - 「核心套件的逾時上限只在設定層設定一次」：`git grep -n -E "testTimeout|hookTimeout|setConfig" -- packages/pickball-core/vitest.config.ts packages/pickball-core/test` 恰一筆。
    - `pnpm --filter ./packages/pickball-core typecheck` 與 `pnpm -r exec tsc --noEmit` exit 0。
  - commit（`test:`）。
  - **紀錄**：commit `2605ed9b`。`pnpm --filter ./packages/pickball-core test --run --reporter=verbose`（跑前跑後 CPU 100%、video-studio 25 個）：`Test Files 13 passed (13)`、`Tests 36 passed (36)`，Duration 14.38s；「每個核心模組可在沒有瀏覽器全域的 node 環境載入」2023 ms（修改前 9615 ms）；最慢 it 為 `import-limits.test.ts`「checkAppendLimits 三段各自恰為上限時通過……」2866 ms。`git grep` 恰一筆：`packages/pickball-core/vitest.config.ts:10:    testTimeout: 30_000,`。core typecheck、`pnpm -r exec tsc --noEmit` exit 0；`--list` 1144／53。diff 只有 D3b 的兩行註解與 `testTimeout` 一行。
  - **審查**：Stage 1（sonnet）APPROVED；Stage 2（opus）APPROVED，無 blocking／non-blocking 項目（另確認 pool 的 dist 無 testTimeout／hookTimeout、vitest 預設以 `??=` 套用，設定可覆寫）。
- [x] 3b.3 REFACTOR：檢查註解是否只寫原因、與該檔既有註解及後端（design D3）的兩行風格一致；有改動則 3b.2 的驗收重跑並 commit（`refactor:`），無壞味道註記 skipped。
  - **紀錄**：skipped。既有檔頭註解未動，新增兩行與後端 D3 風格一致，不 commit。

## 4. 換行設定與文件（C 組）

Depends on: §3b

- [x] 4.1 不適用 TDD（repo 設定檔，dev-workflow「repo 內的文字檔一律以 LF 取出」）：
  - 新增 root `.gitattributes`，內容與 design D5 逐字相同（LF、UTF-8 無 BOM、結尾換行）。
  - 依序執行 `git add .gitattributes`、`git add --renormalize .`。
  - 驗收「加入 .gitattributes 不改動既有檔案」：
    - `git status --porcelain` 恰為 `A  .gitattributes`。
    - `git ls-files --eol` 中不是 `i/lf w/lf` 的清單與 1.1 記錄的逐筆相同。
    - `git check-attr text eol -- nextjs-pickball/components/scoreboard/TeamPanel.contract.test.ts` 顯示 `text: auto`、`eol: lf`。
  - porcelain 有其他檔案時停下回報，不得 commit。
  - commit（`chore:`）。
  - **紀錄**：commit `a958c6e5`。`.gitattributes` 與 D5 逐字相同（16 行，LF、UTF-8 無 BOM、結尾換行）。`git add .gitattributes`、`git add --renormalize .`（一次）後 porcelain 恰為 `A  .gitattributes`。`git ls-files --eol` 的非 `i/lf w/lf` 清單 14 筆，路徑與 `i/`、`w/` 欄與 1.1 逐筆相同，只有 `attr/` 欄由空白變為 `text=auto eol=lf`（symlink 亦同，但 mode 120000 不做轉換）。`git check-attr` 顯示 `text: auto`、`eol: lf`。
- [x] 4.2 不適用 TDD（文件，dev-workflow「Windows 開發環境的注意事項記載於 CLAUDE.md」）：依 design D7 修改兩份文件，其餘段落一字不動。
  - root `CLAUDE.md`「執行環境注意」最後新增「Windows 開發機」一條，含五點（第五點「後端測試偶發 `bad port`」為 5.3 後經 coordinator 2026-12-10 裁定追加，見 design Context 第 12 列）。
  - `hono-pickball/CLAUDE.md`「測試慣例」在 `cloudflareTest()` 那一條之後新增逾時一條。
  - 驗收「CLAUDE.md 記載 Windows 注意事項與後端逾時規則」：
    - `git grep -n "testTimeout" -- CLAUDE.md hono-pickball/CLAUDE.md` 兩檔皆有命中。
    - 第五點追加後：`git grep -n "bad port" -- CLAUDE.md` 有命中，且該次 commit 的 diff 只有「Windows 開發機」條目內新增的一行。
    - `git diff main -- CLAUDE.md hono-pickball/CLAUDE.md` 只有這兩處新增。
  - commit（`docs:`）。
  - **紀錄**：commit `622f50c3`。root `CLAUDE.md` +5 行（「執行環境注意」最後、`## Workspace 細節` 之前）、`hono-pickball/CLAUDE.md` +1 行（`cloudflareTest()` 那一條之後），與 D7 草稿逐字相同（含核心套件同為 30 秒的一句）。`git grep -n "testTimeout"` 命中 `CLAUDE.md:180`、`hono-pickball/CLAUDE.md:62`。`pnpm -r exec tsc --noEmit` exit 0；`--list` 1144／53。
  - **審查**（§4 兩個 task 一併審）：Stage 1（sonnet）APPROVED。Stage 2（opus）APPROVED，無 blocking；另在 scratchpad 暫存 repo 預檢：`core.autocrlf=true` clone 含 `.gitattributes` 的分支為 LF、文件的重新取出步驟可把 `w/crlf` 改為 `w/lf`、binary 規則覆寫 `*` 規則（`check-attr -a a.png` 為 `binary set／diff unset／merge unset／text unset`）。non-blocking 參考：日後若加入不含 NUL 但含 CRLF 位元組的二進位檔，`w/crlf` 檢查會顯示 `i/crlf w/crlf attr/-text`（正確但會誤報）；目前 repo 無二進位檔，不修改。
  - **紀錄（第五點追加，coordinator 2026-12-10 裁定）**：artifact 修訂 `09898afb`（design Context 第 12 列、D7 第五點、Risks；delta 改為五點，本文 350 字），文件 commit `24431d93`（root `CLAUDE.md` 只在「Windows 開發機」內新增一行，`git grep -n "bad port" -- CLAUDE.md` 命中第 182 行）。補審：Stage 1（sonnet）APPROVED；Stage 2（opus）APPROVED，無 blocking（另讀 vitest-pool-workers、miniflare、undici 原始碼確認每個測試檔各起一個 workerd、埠由作業系統分配、連線經 `undici.fetch`）。non-blocking 四點：Context 來源清單順序（已於本次紀錄 commit 調整）、4.2 補記（即本段）、`09898afb` 訊息未提及同 commit 追加的 CRLF 二進位檔 Risk（不改寫歷史）、`netsh` 輸出為「起始埠＋埠數」須自行換算（不修改）。
- [x] 4.3 不適用 TDD（文件，verify 第 1 輪 S4 納入；dev-workflow「Windows 開發環境的注意事項記載於 CLAUDE.md」）：依 design D7 第 3 項，在 `packages/pickball-core/CLAUDE.md`「測試」的「`pnpm test`＝vitest…」那一條之後新增逾時一條，其餘段落一字不動。
  - 驗收：`git grep -n "testTimeout" -- CLAUDE.md hono-pickball/CLAUDE.md packages/pickball-core/CLAUDE.md` 三檔皆有命中；`git diff main -- packages/pickball-core/CLAUDE.md` 只有這一行新增。
  - commit（`docs:`），併入 C 組補審（Stage 1、Stage 2）。
  - **紀錄**：artifact 修訂 `6b0a3ab5`；文件 commit `23f9098e`（Implementer，sonnet）：`packages/pickball-core/CLAUDE.md` +1 行，位於「`pnpm test`＝vitest…」之後、「單檔測試」之前，與 D7 第 3 項逐字相同；`git grep -n "testTimeout"` 命中 `CLAUDE.md:180`、`hono-pickball/CLAUDE.md:62`、`packages/pickball-core/CLAUDE.md:30`；`git ls-files --eol` 為 `i/lf w/lf`。
  - **審查**：Stage 1（sonnet）APPROVED，無 blocking。Stage 2（opus）APPROVED，無 blocking；non-blocking 五點：
    - ① W1 修訂後的 Scenario 以「整次」為不計入單位，同一次若另有真正的失敗會一併不計入；且「pool 啟動失敗」的範圍比 root `CLAUDE.md` 的 `bad port` 一點寬。Scenario 文字為 coordinator 裁定的原文，leader 未改，回報 coordinator 決定。
    - ② 新行結尾沒有「。」，與同節其他條目不一致（D7 草稿照後端文件的寫法）。未改，回報 coordinator 決定。
    - ③ 5.10 漏列同樣含 `dev-workflow` delta 的 `preflight-script`：已於 `9e380557` 補上。
    - ④ D7 Rationale 仍寫「兩處」：已於 `9e380557` 改寫。
    - ⑤ 「30 秒」分散在三份文件與兩個設定，日後改值要一併改：僅提醒，不處置。
- [x] 4.4 不適用 TDD（文件，C 組補審 Stage 2 的意見，coordinator 2026-12-10 裁定採納）：`packages/pickball-core/CLAUDE.md` 在 4.3 新增的那一行句尾補「。」，與同節其他條目一致（design D7 第 3 項草稿已同步）。
  - 驗收：`git diff 23f9098e -- packages/pickball-core/CLAUDE.md` 只有該行句尾多一個「。」。
  - commit（`docs:`）。
  - **紀錄**：commit `d0db6600`（Implementer，sonnet）：`packages/pickball-core/CLAUDE.md` 第 30 行句尾多一個「。」，`git diff 23f9098e` 只有此差異。審查併入 D 組（Stage 1、Stage 2 皆 APPROVED）。

## 4b. E2E 子程序啟動方式（D 組，5.8 gate 後經 coordinator 裁定納入；dev-workflow「測試工具啟動子程序的方式須可在 Windows 執行」、MODIFIED「E2E 登入夾具」）

Depends on: §4

- [x] 4b.1 RED（環境性紅燈，非 TDD）：記錄修改前的失敗。
  - 證據為 coordinator 2026-12-10 19:23 在 `4d99aa5c` 的 5.8 gate 第一段實跑，以及 leader 的查證（design Context 第 13 列）。
  - **不為了再看一次紅燈而重跑 gate**；不 commit。
  - **紀錄**：修改前證據（coordinator 2026-12-10 19:23，HEAD `4d99aa5c`）：`PLAYWRIGHT_HTML_OPEN=never pnpm --filter ./nextjs-pickball exec playwright test --project=chromium --reporter=line` 19 秒後 exit 1、0 個測試執行；`Error: Command failed: pnpm --dir …\hono-pickball db:seed:local`、`[seed-test-account] wrangler 執行失敗 Error: spawnSync pnpm ENOENT`（`hono-pickball/scripts/seed-test-account.ts:60` → `tests/e2e/helpers/test-account.ts:65` → `global-setup.ts:26`）；同次 `db:migrate:local` 成功。
  - leader 查證（node 腳本，不跑 gate）：外層 `execFileSync("pnpm", ["--version"])` 為 `10.17.0`（Volta 的 `pnpm.exe`）；經它啟動的子程序內 `volta-shim-dir-on-PATH=false`、`npm_execpath=undefined`、再呼叫 `pnpm` 為 `ENOENT`；PATH 去掉含 volta 的目錄後外層也 `ENOENT spawnSync pnpm`。`where pnpm`：fnm 只有 `pnpm`／`pnpm.CMD`，Volta 有 `pnpm.cmd`／`pnpm.exe`。未重跑 gate，不 commit。
- [x] 4b.2 GREEN（環境性紅燈的修正，非 TDD）：依 design D10 修改三處。
  - `hono-pickball/scripts/seed-test-account.ts`、`nextjs-pickball/tests/e2e/helpers/test-account.ts`、`nextjs-pickball/tests/e2e/helpers/user-data.ts` 的 `execFileSync("pnpm", …)` 改為 `execFileSync(process.execPath, [<JS 進入點>, …])`，`cwd` 為後端目錄，`stdio` 與錯誤處理不變。
  - 不改 `package.json`、`playwright.config.ts` 與任何 spec 檔。
  - 驗收「子程序不經 pnpm 與 shell 啟動」：`git grep -n -E '"pnpm"|shell:|execSync\(' -- hono-pickball/scripts nextjs-pickball/tests/e2e/helpers` 無輸出。
  - commit（`fix:`）。
  - **紀錄**：commit `d50e25f4`（Implementer，sonnet；3 檔 +17／-8）。三處皆為 `execFileSync(process.execPath, [wranglerEntry 或 seed 腳本, …], { cwd: <後端根目錄>, stdio: <原值> })`，參數與 D10 表相同；`user-data.ts` 的 catch、seed 腳本的 `finally` 未動。`git grep -n -E '"pnpm"|shell:|execSync\(' -- hono-pickball/scripts nextjs-pickball/tests/e2e/helpers` 無輸出（exit 1）；`process.execPath` 的實際呼叫 4 處（seed 1、`test-account.ts` 2、`user-data.ts` 1）。
  - **審查**（D 組，4.4、§4b 一併審）：Stage 1（sonnet）APPROVED，無 blocking；non-blocking 兩點（tasks 尚未勾選，本次補上；`test-account.ts` 兩行過長，見 4b.3）。Stage 2（opus）APPROVED，無 blocking：以實驗確認 Windows 上 13 種特殊參數（空白、引號、`%PATH%`、`^&`、`!x!`、`|<>`、結尾反斜線、空字串、中文、含 `''` 的 SQL）經 `execFileSync(process.execPath, …)` 與 wrangler bin 的第二層 `spawn` 後原樣抵達；wrangler 的 `d1 execute` 不經 shell；錯誤訊息的洩漏面與修改前相同（`user-data.ts` 的 catch 不帶指令全文；seed 的錯誤只含路徑，暫存 SQL 檔已於 `finally` 刪除）；macOS 上 cwd 與環境變數行為等價。non-blocking 三點：N1 `test-account.ts` 兩次呼叫排版不一致 → `289e8146`；N2 root `CLAUDE.md` 與 design 把「不會跳脫參數」的主詞寫成 Windows（實際為 Node，各平台皆然）→ `9465a8d8`、`a3597292`；N3「只會找 `pnpm.exe`」嚴格說還會找 `.com`（Context 第 13 列已寫 `.exe`／`.com`）→ 不改。
- [x] 4b.3 REFACTOR：無壞味道時記 skipped，不 commit。
  - **紀錄**：Implementer 初判 skipped；之後依 Stage 2 的 N1，以 `289e8146`（`style:`，依 REFACTOR 慣例應為 `refactor:`，已 commit 不改寫歷史）把 `test-account.ts` 兩次 `execFileSync` 改為與 `user-data.ts` 相同的「每個引數一行」排版，token 序列不變。之後 `pnpm -r exec tsc --noEmit` exit 0、兩個 helper 的 eslint 0 errors、冒煙 1 重跑 2 passed（8.8s）。
- [x] 4b.4 不適用 TDD（文件）：root `CLAUDE.md`「Windows 開發機」追加第六點（design D7），只新增一行。
  - 驗收：`git grep -n "process.execPath" -- CLAUDE.md` 有命中，且該 commit 的 diff 只有這一行新增。
  - commit（`docs:`）。
  - **紀錄**：commit `66658645`（+1 行，與 D7 第六點逐字相同，`git grep -n "process.execPath" -- CLAUDE.md` 命中第 183 行）；依 D 組 Stage 2 的 N2，`a3597292` 把該行「Windows 不會跳脫參數」改為「Node 只把參數以空白串接後交給 shell、不會跳脫」（D7 草稿同步於 `9465a8d8`）。
- [x] 4b.5 驗收（指令，leader）：
  - regression guard：`pnpm --filter ./hono-pickball test --run test/seed-test-account.test.ts` 全過（不改名、不改斷言；它只涵蓋 SQL 產生，不涵蓋子程序）。
  - `pnpm --filter ./hono-pickball db:migrate:local` 與 `pnpm --filter ./hono-pickball db:seed:local` 各直接執行一次，皆 exit 0。
  - `pnpm -r exec tsc --noEmit` 與 `pnpm --filter ./hono-pickball typecheck` exit 0；`pnpm --filter ./nextjs-pickball exec eslint tests/e2e/helpers/test-account.ts tests/e2e/helpers/user-data.ts` 0 errors。
  - `pnpm --filter ./nextjs-pickball exec playwright test --list` 仍為 `Total: 1144 tests in 53 files`。
  - **紀錄**（HEAD `66658645`～`289e8146`）：
    - `pnpm --filter ./hono-pickball test --run test/seed-test-account.test.ts`：`Test Files 1 passed (1)`、`Tests 5 passed (5)`，Duration 23.76s，exit 0。
    - `pnpm --filter ./hono-pickball db:migrate:local`：exit 0（4 秒），`✅ No migrations to apply!`；`pnpm --filter ./hono-pickball db:seed:local`：exit 0（3 秒），wrangler `Executing on local database DB (DB)`，6 段結果皆 `"success": true`，無 error。
    - `pnpm -r exec tsc --noEmit` exit 0（48 秒；`289e8146` 後重跑 exit 0）；`pnpm --filter ./hono-pickball typecheck` exit 0（14 秒；注意 `hono-pickball/tsconfig.json` 的 include 只有 `src/**` 與 `worker-configuration.d.ts`，`scripts/seed-test-account.ts` 不在任何型別檢查範圍內，這是既有狀態）；`pnpm --filter ./nextjs-pickball exec eslint tests/e2e/helpers/test-account.ts tests/e2e/helpers/user-data.ts` exit 0、0 errors（`289e8146` 後重跑亦同）。
    - `playwright test --list`：`Total: 1144 tests in 53 files`。
    - 環境：經 pnpm 執行時的 Node 為 v24.15.0（`Unsupported engine` 警告），`process.execPath` 即此 Node。
- [x] 4b.6 E2E 冒煙（coordinator 授權的唯一例外）：
  - 先確認 `:3005` 與 `:8787` 有回應；dev server 由 coordinator 開著，leader 不得停止或另起，沒在跑就停下回報。
  - 冒煙 1，對應「E2E 的 globalSetup 在 Windows 上完成 migration 與 seed」：`PLAYWRIGHT_HTML_OPEN=never pnpm --filter ./nextjs-pickball exec playwright test --project=chromium --reporter=line tests/e2e/specs/api-health.spec.ts`。
  - 冒煙 2，對應「清空測試帳號資料的 helper 在 Windows 上可執行」：`PLAYWRIGHT_HTML_OPEN=never pnpm --filter ./nextjs-pickball exec playwright test --project=user-data --reporter=line tests/e2e/user-data/scoreboard-sync.spec.ts -g "清空使用者資料後仍為登入態且雲端為初始比分"`。
  - 只判斷 globalSetup 與 helper 是否成功；test 若因其他原因失敗，照貼錯誤原文，不修。
  - **紀錄**：跑前 `curl` `:3005` 200、`:8787/api/health` 200（listener PID 28600／37624，coordinator 開的，未動）。
    - 冒煙 1（19:53:43，HEAD `66658645`）：`Running 2 tests using 2 workers`，`[chromium] › tests\e2e\specs\api-health.spec.ts` 兩個 test，`2 passed (10.2s)`，exit 0（12 秒）；`tests/e2e/.auth/test-account.json` 於 19:53:51 重寫，可知 globalSetup 完整跑完 migrate、seed 與登入（沒有缺帳密的警告）。`289e8146` 後重跑：`2 passed (8.8s)`，exit 0。
    - 冒煙 2（19:54:03）：`[user-data] › tests\e2e\user-data\scoreboard-sync.spec.ts:150:6 › /scoreboard 雲端同步 › 清空使用者資料後仍為登入態且雲端為初始比分`，`1 passed (13.4s)`，exit 0（15 秒）。
    - 兩個冒煙都沒有因其他原因失敗的 test。

## 4c. E2E 注意事項文件（E 組，5.8 gate 結果入帳時經 coordinator 裁定納入；dev-workflow「Windows 上執行 E2E 的注意事項記載於 CLAUDE.md」）

Depends on: §4b

- [ ] 4c.1 不適用 TDD（文件）：root `CLAUDE.md`「Windows 開發機」在第六點之後追加第七點「E2E」（design D7 第七點草稿、D11），只寫已驗證的事實，其餘段落一字不動；不改 `playwright.config.ts`、spec 檔與產品程式。
  - 驗收「CLAUDE.md 記載 Windows 上執行 E2E 的注意事項」：Reviewer 逐項核對五項；`git grep -n -E "workers=2|mobile-safari|PLAYWRIGHT_HTML_OPEN=never|\.next" -- CLAUDE.md` 四個字樣皆有命中；該 commit 的 diff 只有「Windows 開發機」條目內新增的這一點（不超過約 12 行）。
  - commit（`docs:`），經 E 組 Stage 1（sonnet）、Stage 2（opus）審查。

## 5. 驗收

Depends on: §4、§4b、§4c

- [x] 5.1 驗收（指令）：`pnpm -r exec tsc --noEmit`、`pnpm --filter ./hono-pickball typecheck`、`pnpm --filter ./packages/pickball-core typecheck` 皆 exit 0；`pnpm lint` 的 errors／warnings 與 1.1 相同。
  - **紀錄**（HEAD `e872d21f`，CPU 100%）：`pnpm -r exec tsc --noEmit` exit 0（51 秒）；hono typecheck exit 0（85 秒）；core typecheck exit 0（40 秒）；`pnpm lint` exit 0，0 errors／3 warnings（與 1.1 相同三處），306 秒。
  - **§4b 之後的補記（verify 第 2 輪 S2）**：上列紀錄早於 §4b 的程式改動（`d50e25f4`、`289e8146`）。§4b 之後重跑的是：
    - `pnpm -r exec tsc --noEmit`：exit 0（`66658645` 時 48 秒；`289e8146` 後重跑 exit 0）。
    - `pnpm --filter ./hono-pickball typecheck`：exit 0（14 秒）。
    - `pnpm --filter ./nextjs-pickball exec eslint tests/e2e/helpers/test-account.ts tests/e2e/helpers/user-data.ts`：exit 0，0 errors／0 warnings（兩次的輸出除 pnpm 的 `Unsupported engine` 警告外沒有任何 ESLint 訊息；`289e8146` 前後各一次）。
    - 未重跑 `packages/pickball-core` typecheck：§4b 沒有改到核心套件。
    - 全套 `pnpm lint` 在 §4b 之後**尚未重跑**，由 coordinator 在 E2E gate 的空檔補跑，結果記在下一行。
    - coordinator 補跑：待填
  - **5.2～5.4 在 §4b 之後不重跑的理由**：§4b 只改 `hono-pickball/scripts/seed-test-account.ts` 與 `nextjs-pickball/tests/e2e/helpers/{test-account,user-data}.ts`。
    - 前端 vitest（`nextjs-pickball/vitest.config.ts`）的 `include` 為 `**/*.{test,spec}.{ts,tsx}`，`exclude` 含 `**/e2e/**`，兩個 helper 不在範圍內。
    - 後端與核心套件 vitest 的 `include` 皆為 `test/**/*.test.ts`，不含 `scripts/`。
    - `git grep` 確認沒有任何單元測試匯入這三個檔：後端測試匯入的是未改動的 `src/db/seed/test-account.ts`，不是 `scripts/seed-test-account.ts`。
- [x] 5.2 驗收（指令，regression guard）：「前端單元測試在 Windows 上全數通過」。
  - 確認沒有其他重負載正在執行，然後 `pnpm --filter ./nextjs-pickball test --run`。
  - 預期 **259 檔／1620 測試全過**，0 failed（修改前為 1 failed）。記錄 Duration。
  - 出現失敗時停下回報（前端 vitest 設定不在授權範圍），並區分是 vitest 的 `Test timed out in 5000ms`、testing-library 的 `waitFor`／`findBy` 逾時，還是其他原因，附檔名、it 名稱與耗時。
  - **紀錄**：本 repo 無其他重負載；跑前 CPU 100%、video-studio process 25 個（18:41:48），跑後 100%、25 個（18:48:55）。`Test Files 259 passed (259)`、`Tests 1620 passed (1620)`，0 failed，Duration 411.46s（指令總耗時 424 秒）。
- [x] 5.3 驗收（指令，環境性紅燈的修正）：「後端單元測試在較慢的開發機上連跑兩次全數通過」。
  - 確認沒有其他重負載正在執行，然後以 `pnpm test:api --run --reporter=verbose` **前景連跑兩次**（第一次結束後才開始第二次）。
  - 預期兩次皆 **29 檔／244 測試全過**，沒有 `Test timed out`。
  - 每次記錄 Duration、最慢 it 的檔名、it 名稱與耗時、超過 5 秒的 it 數。
  - 任一次失敗，或最慢 it 超過 15 秒：停下回報 coordinator（execution-plan Escalation）。
  - **coordinator 2026-12-10 裁定（本次適用）**：「最慢 it 超過 15 秒就停」的門檻以「沒有其他負載的機器」為前提（Scenario 的 GIVEN）。本次外部負載 100%，不符合該前提，所以本次改為：**兩次皆 0 failed 即可繼續，最慢 it 超過 15 秒只需照實記錄數字與當下 CPU 負載**，不必停下。任何一次有 failed 仍然停下回報。delta 中該 Scenario 的 GIVEN 不改（當時的裁定；verify 第 1 輪 W1 後已修訂該 Scenario，見本 task 最後一點）。
  - **紀錄**（三次都列；第一、二次 HEAD `e872d21f`，本 repo 無其他重負載）：
    - 第一次：跑前 CPU 100%、video-studio 25 個（18:49:09），跑後 100%、25 個（18:54:23）。`Test Files 29 passed (29)`、`Tests 244 passed (244)`，無 `Test timed out`，Duration 299.83s（指令 311 秒），exit 0。最慢 it：`test/expected-user-guard.test.ts`「每條使用者資料路由在預期帳號與 session 不符時皆回 401 ACCOUNT_MISMATCH 且資料不變」10288 ms；超過 5 秒的 it 2 個（另一個為同檔「缺少或空白的預期帳號標頭……」5371 ms）；超過 15 秒 0 個。
    - 第二次：跑前 CPU 100%、video-studio 25 個（18:54:29），跑後 100%、25 個（19:00:07）。**exit 1**：`Test Files 28 passed (28)`、`Tests 242 passed (242)`、`Errors 1 error`，Duration 307.42s（指令 330 秒）。失敗原文為 `Error: [vitest-pool]: Failed to start cloudflare-pool worker for test files …/hono-pickball/test/auth-google.test.ts.`，`Caused by: TypeError: fetch failed`，`Caused by: Error: bad port`（undici `lib/web/fetch/response.js` `makeNetworkError`）。`auth-google.test.ts`（2 個 it）整檔沒有執行，所以少 1 檔／2 測試；**不是 `Test timed out`**，已執行的 242 個 it 全過。最慢 it：同上 it 13484 ms；超過 5 秒 1 個；超過 15 秒 0 個。
    - leader 判讀（未驗證，供 coordinator 裁定）：`bad port` 是 undici 依 Fetch 規範拒絕連往封鎖清單埠號（`lib/web/fetch/constants.js` 的 `badPorts`）時的錯誤；推測 pool 啟動 workerd 時拿到的隨機埠號落在該清單，屬與本 change 無關的偶發。依規則未重跑、未改設定，停下回報。
    - **coordinator 2026-12-10 裁定**：第二次的 `bad port` 視為與本 change 無關的環境性偶發，補跑一次；第三次 29 檔／244 測試、0 failed、沒有 `Test timed out` 即視為通過。查證依據（coordinator 實測）：`netsh int ipv4 show dynamicport tcp` 為 Start Port 1024、Number of Ports 13977（1024～15000），不是 Windows 預設的 49152～65535；`undici@7.24.8` `lib/web/fetch/constants.js` 的 `badPorts` 有多個落在此範圍（1719、1720、1723、2049、3659、4045、4190、5060、5061、6000、6566、6665～6669、6679、6697、10080），`lib/web/fetch/index.js:549` 遇到時回 `makeNetworkError('bad port')`；作業系統分配給 workerd 的隨機埠落在該清單時 pool 的 `fetch` 被拒，單次機率約 19／13977，一次全套要啟動幾十個 worker，偶爾會中，與逾時設定及本 change 的改動無關（design Context 第 12 列）。第二次的結果照實保留為 exit 1，不改寫。
    - 第三次（補跑，HEAD `e6588f64`）：跑前 CPU 100%、video-studio 13 個（19:05:17），跑後 100%、22 個（19:11:41）。`Test Files 29 passed (29)`、`Tests 244 passed (244)`，無 `Test timed out`、無 error，Duration 350.19s（指令 379 秒），exit 0。最慢 it：`test/expected-user-guard.test.ts`「每條使用者資料路由在預期帳號與 session 不符時皆回 401 ACCOUNT_MISMATCH 且資料不變」8828 ms；超過 5 秒 1 個；超過 15 秒 0 個。
    - 三次的最慢 it 皆為上述同一個 it（10288／13484／8828 ms），皆低於 15 秒與 30 秒上限。
    - **verify 第 1 輪 W1 後修訂（2026-12-10）**：該 Scenario 的 GIVEN 改為「本 repo 沒有其他重負載指令同時執行」；WHEN 加上「若某次因 pool 啟動失敗（如 `bad port`）使測試檔整檔未執行，該次不計入，照實記錄後補跑」（C 組補審後經 coordinator 裁定再補「未計入的那一次，已執行的測試仍須 0 failed、沒有 `Test timed out`」；第二次已執行的 242 個 it 全過、沒有 `Test timed out`，符合此條件）；THEN 改為「計入的兩次皆 29 個測試檔全數執行、0 failed」。標題與 Requirement 本文不動。**依修訂後 Scenario，第一、三次計入**；第二次不計入，紀錄照實保留。
- [x] 5.4 驗收（指令）：`pnpm --filter ./packages/pickball-core test --run` 為 13 檔／36 測試全過（1.1 在外部負載 100% 時為 1 failed；§3b 修改後預期全過）。
  - **紀錄**（HEAD `24431d93`；跑前跑後 CPU 100%、video-studio 22 個）：`Test Files 13 passed (13)`、`Tests 36 passed (36)`，Duration 5.47s；模組邊界 it 1382 ms，為最慢 it；超過 5 秒 0 個。
- [x] 5.5 驗收（指令）：依 test-plan「指令驗收」表的「範圍」「產品零變動」「禁改路徑」「E2E 載入」四列逐列執行並記錄。
  - `git diff main --stat` 恰為 proposal Impact 的 10 檔（含 `packages/pickball-core/vitest.config.ts`、verify 第 1 輪 S4 納入的 `packages/pickball-core/CLAUDE.md`，以及 5.8 gate 後納入的 `hono-pickball/scripts/seed-test-account.ts` 與兩個 E2E helper）加本 change 的 openspec 目錄。
  - 產品路徑只有 `client-data-imports.test.ts` 一檔。
  - 禁改路徑 diff 無輸出（禁改清單已不含 `packages/pickball-core/vitest.config.ts`）。
  - `--list` 為 `Total: 1144 tests in 53 files`。
  - **紀錄**（HEAD `24431d93`）：`git diff main --stat` 為 14 檔：`.gitattributes`、`CLAUDE.md`、`hono-pickball/CLAUDE.md`、`hono-pickball/vitest.config.ts`、`nextjs-pickball/components/guide/client-data-imports.test.ts`、`packages/pickball-core/vitest.config.ts` 共 6 檔，加 `openspec/changes/windows-test-compat/` 下 8 檔。產品零變動列只有 `client-data-imports.test.ts`（+8／-3）。禁改路徑 diff 無輸出。`--list` 為 `Total: 1144 tests in 53 files`。
  - **紀錄（verify 第 1 輪 S4 後重跑，HEAD `9e380557`）**：`git diff main --stat` 為 15 檔：上列 6 檔加 `packages/pickball-core/CLAUDE.md`，共 7 檔，另加 `openspec/changes/windows-test-compat/` 下 8 檔。產品零變動列仍只有 `client-data-imports.test.ts`（+8／-3）。禁改路徑 diff 0 行。逾時設定 `git grep` 仍只命中兩個 `vitest.config.ts` 各一筆。
  - **紀錄（5.8 gate 範圍擴大後重跑，HEAD `289e8146`）**：`git diff main --stat` 為 18 檔：proposal Impact 的 10 檔（上列 7 檔加 `hono-pickball/scripts/seed-test-account.ts`、`nextjs-pickball/tests/e2e/helpers/test-account.ts`、`nextjs-pickball/tests/e2e/helpers/user-data.ts`）加 `openspec/changes/windows-test-compat/` 下 8 檔。產品零變動列仍只有 `client-data-imports.test.ts`（+8／-3）。禁改路徑（另加 `nextjs-pickball/tests/e2e/global-setup.ts`）diff 0 行。子程序 `git grep` 無輸出；逾時設定 `git grep` 只命中兩個 `vitest.config.ts` 各一筆。`--list` `Total: 1144 tests in 53 files`。
- [x] 5.6 驗收（指令，只在 repo 外的暫存 clone 執行）：「新的 Windows clone 以 LF 取出」與「既有的 CRLF 工作樹重新取出一次後改為 LF」。
  - 設 `T=C:/Users/user/AppData/Local/Temp/wtc-eol-check`，先 `rm -rf "$T"`，再依序執行：
    - ① `git clone -q -c core.autocrlf=true --branch change/windows-test-compat C:/Users/user/Desktop/project/hono-nextjs-pickball "$T/new"`，再 `git -C "$T/new" ls-files --eol | grep -c "w/crlf"`：預期 `0`（`grep -c` 為 0 時 exit 1 屬正常）。
    - ② `git clone -q -c core.autocrlf=true --branch main C:/Users/user/Desktop/project/hono-nextjs-pickball "$T/old"`，記錄 `w/crlf` 筆數：預期 > 0，重現問題。
    - ③ `git -C "$T/old" switch -q change/windows-test-compat`，記錄 `w/crlf` 筆數：照實記錄，預期仍 > 0。
    - ④ `git -C "$T/old" rm -r --cached -q .` 後 `git -C "$T/old" reset --hard -q`，記錄 `w/crlf` 筆數：預期 `0`。
    - ⑤ `rm -rf "$T"`。
  - 確認主 repo 的 `git status --porcelain` 仍為空、`git config core.autocrlf` 仍為 `false`。
  - ④ 的指令必須與 4.2 寫進 root `CLAUDE.md` 的步驟相同；① 或 ④ 不為 0 時停下回報，並撤回文件中未驗證的步驟。
  - **紀錄**（分支 HEAD `24431d93`）：① `w/crlf` 0；② `main` clone 1991；③ switch 後 1978（porcelain 0 行）；④ `git rm -r --cached -q .`＋`git reset --hard -q` 後 0（porcelain 0 行）；⑤ 已刪除，確認目錄不存在。主 repo 前後 `core.autocrlf=false`、`core.eol=lf` 不變，porcelain 為空。④ 的指令與 root `CLAUDE.md` 的步驟相同。
- [x] 5.7 驗收（指令）：收尾檢查並記錄審查結論。
  - `DO_NOT_TRACK=1 openspec validate windows-test-compat --strict` 通過且 0 WARNING（5.8 gate 後：只容許 MODIFIED「E2E 登入夾具」本文過長那一則 WARNING，`--strict` 因此 exit 1，coordinator 裁定接受，design D9；除此之外不得有其他 WARNING）。
  - 以 `DO_NOT_TRACK=1 openspec show windows-test-compat --json --deltas-only` 量測 ADDED 各條本文皆 ≤ 500（propose 值 314／446／254／315；核心套件一條於 apply 1.1 後新增時為 363；CLAUDE.md 一條於 5.3 後追加 `bad port` 一點後為 350）。
  - Stage 1（sonnet）、Stage 2（opus）各組結論與 Final（opus）結論記於本 task 後方。
  - 本檔勾選數與 `git log main..HEAD` 對得上。
  - commit 本檔（`chore:`）。
  - **紀錄**：
    - `DO_NOT_TRACK=1 openspec validate windows-test-compat --strict`：`Change 'windows-test-compat' is valid`；`--json` 的 issues 為空（0 ERROR、0 WARNING）。
    - 五條 ADDED 本文：314／446／363／254／350（路徑分隔符／後端逾時／核心套件逾時／LF 取出／CLAUDE.md 注意事項），皆 ≤ 500。
    - **審查結論**：
      - A 組（§2）：Stage 1（sonnet）APPROVED；Stage 2（opus）APPROVED，無 blocking／non-blocking。
      - B 組（§3＋§3b 一併審）：Stage 1（sonnet）APPROVED；Stage 2（opus）APPROVED，無 blocking／non-blocking。
      - C 組（§4）：Stage 1（sonnet）APPROVED；Stage 2（opus）APPROVED，non-blocking 一點（不含 NUL 但含 CRLF 位元組的二進位檔會讓 `w/crlf` 檢查誤報），依 coordinator 裁定記入 design Risks。
      - C 組第五點（`bad port`）補審：Stage 1（sonnet）APPROVED；Stage 2（opus）APPROVED，non-blocking 四點，處置見 4.2 紀錄。
      - Final（opus）：APPROVED，無 blocking；non-blocking 一點（proposal／overview 等仍寫「連跑兩次皆全過」，未反映 5.3 的實際經過），已於 `179e41a6` 在 proposal Impact 表與 overview 補註；delta Scenario 依 coordinator 裁定不改（verify 第 1 輪 W1 後已修訂，見 5.3）。Final 另自行實跑核心套件 13／36 全過、`client-data-imports.test.ts` 單檔 1 passed。
      - 各組皆未退回，無升級。
    - **與 execution-plan 的偏離（照實記錄，coordinator 已接受）**：
      - 派工單中 tasks、test-plan、spec、design 的片段，是由 leader 以 script 從 artifact 原文機械擷取到 scratchpad（`dispatch-{A,B,C}.md`），要求 subagent 先全文讀取，而不是逐字貼進 prompt；「派工單必帶」a～n 則逐字貼進每一張 Implementer 派工單。
      - 最初各組 Stage 1／Stage 2 的 Reviewer 派工單沒有附「派工單必帶」全文（只附唯讀、不跑全套等限制）；第五點補審與 Final 的派工單已附與審查者有關的條目（不 push、不動分支、不改檔、重負載限制、回報格式）。
      - 第五點的 root `CLAUDE.md` 一行由 leader 依 coordinator 指示親自修改（`24431d93`），非 Implementer。
    - **環境**：subagent 編輯檔案時，PostToolUse 的逐檔 ESLint hook 回報 `Can't spawn program … corepack`（subagent 的 PATH 找不到 corepack），hook 沒有實際執行。本 change 改到的前端檔只有 `client-data-imports.test.ts`，已手動 `eslint` 0 errors，5.1 全套 lint 亦涵蓋（0／3，與基線相同）。未修改 hook 或設定。
    - **verify 第 1 輪處置後重跑（HEAD `9e380557`）**：`DO_NOT_TRACK=1 openspec validate windows-test-compat --strict` 為 `Change 'windows-test-compat' is valid`，`--json` 的 issues 為空；五條 ADDED 本文 314／446／363／254／435（CLAUDE.md 一條因 S4 由 350 增為 435），皆 ≤ 500；勾選 21 項（新增 4.3）；verify 第 1 輪相關 commit：`6b0a3ab5`（artifact）、`23f9098e`（4.3 文件）、`9e380557`（補審意見）、本次紀錄 commit。
    - **5.8 gate 範圍擴大後重跑（HEAD `7fe6bf82`）**：
      - `DO_NOT_TRACK=1 openspec validate windows-test-compat --strict`：`Change 'windows-test-compat' has issues`，唯一一則為 `⚠ [WARNING] dev-workflow/spec.md: MODIFIED "E2E 登入夾具": Requirement text is very long (>500 characters). …`，exit 1；`--json` 的 issues 恰此一則，0 ERROR。不加 `--strict`：`Change 'windows-test-compat' is valid`（附同一則 WARNING）。原因是主 spec 既有 Requirement 的長度，coordinator 裁定接受（design D9）。
      - 本文長度：ADDED 314／446／363／254／474／482（CLAUDE.md 一條因第六點由 435 增為 474；子程序那一條初稿 498，Final 複審後為 482），皆 ≤ 500；MODIFIED「E2E 登入夾具」2476。Scenario：ADDED 14 個、MODIFIED 5 個（與主 spec 相同）。
      - MODIFIED 與主 spec 現行全文以檔案 `diff`：只差第 28 行（`clearTestAccountUserData()` 的啟動方式）。
      - 封存模擬（scratchpad 複本，用完已刪）：封存前 `validate --specs --strict` 0 ERROR／150 WARNING；`openspec archive windows-test-compat -y` 為 `+ 6, ~ 1, - 0, → 0`；封存後仍 0 ERROR／150 WARNING；`dev-workflow` Requirement 33、Scenario 85，python 計數法回報無重複。
      - 新增標題（子程序那一條與其三個 Scenario）在主 spec 與其他未封存 change 中 0 筆重名；`git grep -n "E2E 登入夾具" -- openspec/changes` 除本 change 外只命中 `archive/`。
      - **審查結論**：D 組 Stage 1（sonnet）APPROVED、Stage 2（opus）APPROVED（見 4b.2）。Final（opus，對 `4d99aa5c..HEAD` 的全部增量）：CHANGES REQUESTED，blocking 一點（5.5 驗收條件仍寫「7 檔」），審查者註明「改完這一句就可以視為 APPROVED」；已於 `7fe6bf82` 改為 10 檔，同一 commit 一併處理 non-blocking：design D8／D9／D10／Risks 的殘留措辭與 type stripping 理由、execution-plan 的「三組」與表格空行與派工單必帶 d／e、test-plan 改動檔 lint 列、delta 子程序那一條刪去相對修改前的一句並把 Scenario 改為「三個檔案內每一個 `execFileSync`」。保留未改：歷史紀錄中的「五條／五點／20 項」；MODIFIED 括號內重述「不經 pnpm 與 shell」與 ADDED 有少量重疊（內容一致，審查者認為可接受）。
      - **勾選數**：28 項（新增 4.4、4b.1～4b.6）；5.8～5.10 未勾。本輪相關 commit：`b3dcaebe`、`9465a8d8`、`7fe6bf82`（artifact），`d0db6600`（4.4），`d50e25f4`（4b.2），`289e8146`（4b.3），`66658645`、`a3597292`（4b.4），本次紀錄 commit。
    - **（第一次收尾，HEAD `4d99aa5c`）勾選數與 commit**：本檔勾選 20 項（1.1～5.7，5.8～5.10 由 coordinator 執行）。實作 commit：2.2 `e255e3b9`、3.2 `4bee09d5`、3b.2 `2605ed9b`、4.1 `a958c6e5`、4.2 `622f50c3`＋第五點 `24431d93`；1.1 `0dcd4e8e`、1.2 `b882a846`；REFACTOR 2.3／3.3／3b.3 皆 skipped 無 commit；2.1／3.1／3b.1 依規不 commit；5.1～5.6 的紀錄在 `e6588f64`、`a03ebc8d`；artifact 修訂 `07827c5a`、`09898afb`、`179e41a6`；§2～§4 紀錄 `0a379e75`、`a4a7bbef`、`e872d21f`；本 task 為最後一個 `chore:` commit。
- [ ] 5.8 E2E 驗收（合併前 gate，coordinator；兼 Windows 上的 E2E 基線）：
  - 在 verify 收斂後的最新 HEAD，清 `.next`、預熱後依序（一次一個、前景）執行全瀏覽器 gate：chromium、firefox、webkit、mobile-chrome、mobile-safari、i18n、user-data、recording。
  - 每個 project 記錄 passed／skipped／failed 與耗時，作為 Windows 上的 E2E 基線。
  - 失敗時：
    - 先判斷是產品錯誤、負載，還是 Windows 特有。
    - 疑似負載造成者，對失敗段重跑，並以同負載對照 `main`（`git worktree add <repo 外暫存目錄> main`，只供對照，用完 `git worktree remove`）。
    - Windows 特有的失敗記錄後回報，是否併入本 change 由 coordinator 判斷。
  - 本 change 不跑 preview（產品與建置設定零變動）。數字記入本 task 紀錄。
- [ ] 5.9 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存。最多四輪；critical 依前批裁決可再多兩輪。各輪數字記入本 task，處置記入 design「Verify 處置紀錄」。
  - **第 1 輪**（2026-12-10，對象 `4d99aa5c`）：CRITICAL 0／WARNING 2／SUGGESTION 4，全數處理，處置與 commit 見 design「Verify 處置紀錄」。第 2 輪由 coordinator 執行。
  - **第 2 輪**（2026-12-10，對象 `5c011c32`）：CRITICAL 0／WARNING 0／SUGGESTION 3；第 1 輪的 W1、W2、S1～S4 確認處理乾淨。3 項 suggestion 全數處理，處置見 design「Verify 處置紀錄」。
- [ ] 5.10 合併封存（coordinator）：
  - `--no-ff` 合併後 archive。
  - 封存後 `DO_NOT_TRACK=1 openspec validate --specs --strict` 為 0 ERROR，WARNING 不多於封存前（起點 150）。
  - `openspec/specs/dev-workflow/spec.md` 以 root `CLAUDE.md` 的 python 計數法回報「無重複」；Requirement 數＝封存前主 spec 的實測值＋本 delta 的 ADDED 條數，Scenario 數＝封存前主 spec 的實測值＋本 delta 的 ADDED Scenario 數。verify 第 1 輪時主 spec 為 27／71、本 delta 為 5／11，預期 32／82；5.8 gate 後本 delta 為 ADDED 6 條／14 個 Scenario 加 MODIFIED 1 條（MODIFIED 不改變條數與 Scenario 數），預期 33／85（propose 時在 scratchpad 複本模擬為 31／80，當時 delta 為 4／9，之後加入核心套件一條）；5.8 gate 結果入帳後本 delta 為 ADDED 7 條／15 個 Scenario 加 MODIFIED 1 條，預期 **34／86**（scratchpad 複本實測，見 5.7）。若其他含 `dev-workflow` delta 的 change（目前有 `live-board-share`、`preflight-script`）先封存，基數以封存當時的實測為準。
  - 本 change 無新增翻譯用語，術語表不追加。
  - runbook「起點基線」回填 P0 合併後的數字（前端、後端、核心、`--list`、E2E 各 project），並更新「狀態快照」與「各棒紀錄」後 commit。
