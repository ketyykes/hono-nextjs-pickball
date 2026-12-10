# Test Plan: windows-test-compat

> **本 change 沒有 TDD 的 RED**（design D8）。各項改動的性質如下：
> - **環境性紅燈的修正（非 TDD）**：`client-data-imports.test.ts`、後端逾時與核心套件逾時（後者為 apply 1.1 後經 coordinator 裁定納入），以及 E2E 子程序的啟動方式（5.8 gate 後經 coordinator 裁定納入，design D10）。這四項的失敗早已存在，是 Windows 環境造成的；修的是既有測試與測試設定本身，沒有產品行為可以先寫失敗測試。
> - **不適用 TDD**：`.gitattributes` 與文件（root、`hono-pickball`、`packages/pickball-core` 三份 `CLAUDE.md`；最後一份為 verify 第 1 輪 S4 納入；root 的「E2E」一點為 5.8 gate 結果入帳時納入）。
>
> 下表的「測試」都是**既有**測試（名稱一字不改），或可重現的指令驗收。**不新增任何測試，不新增 E2E。**
>
> 誠實標註：
> - 任何角色都不得把修改前的失敗稱為 RED、把修改後的通過稱為 GREEN 的 TDD 證據。
> - **不得以暫改斷言、縮短逾時、改回 CRLF 等 mutation 方式製造或宣稱紅燈。**
> - 單檔重跑若沒有重現逾時，照實記錄，不得為了看到紅燈而反覆重跑。
>
> **Tier 欄**：
> - `unit`：既有的 vitest 測試（後端測試在 workerd 中執行，仍屬本專案的單元測試）。
> - `integration`：以指令驗證工具鏈或設定的整體效果（git 取出、grep、文件核對），不是新寫的測試。
>
> 指令一律在 repo 內執行：`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && <指令>`。單檔測試的 `--run` 前不可加 `--`。
> 表格內指令中的 `\|` 是 markdown 跳脫，實際執行時為 `|`。

## dev-workflow

### Requirement: 單元測試不依賴作業系統的路徑分隔符

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 既有 it「client 元件不匯入指南資料模組（目錄列除外）」（`nextjs-pickball/components/guide/client-data-imports.test.ts`） | 指南資料匯入守門在 Windows 上通過 | **修改前**（apply 2.1 實跑）：`pnpm --filter ./nextjs-pickball test --run components/guide/client-data-imports.test.ts` → `Tests 1 failed (1)`，diff 為 `"file": "components\\guide\\TocBar.tsx"`。**修改後**：同指令 → `Tests 1 passed (1)`，違規清單恰為 `TocBar.tsx` 的兩筆 | 環境性紅燈的修正（非 TDD）：既有 it 在 Windows 上本來就紅 | unit |
| 程式碼審查：掃描檔路徑與相對路徑換算以 `/` 分隔 | 路徑換算結果以正斜線分隔 | `listSourceFiles` 推入的路徑與 `toProjectPath` 相對路徑分支的回傳值都經 `toPosixPath`；期望值字面量、it 名稱、掃描範圍、斷言與修改前逐字相同（`git diff main -- <該檔>` 只有 design D1 的三處） | regression guard：Windows 上相對路徑匯入的漏判沒有失敗的測試可以先寫，以審查確認 | integration |
| 前端全套既有測試 | 前端單元測試在 Windows 上全數通過 | `pnpm --filter ./nextjs-pickball test --run` → **259 檔／1620 測試全過**，0 failed（修改前為 1 failed，即上列的 it） | regression guard：確認只有上列 it 由紅轉綠，其餘不受影響 | unit |

### Requirement: 後端測試的逾時上限須涵蓋較慢的開發機

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 後端全套既有測試（重點：`hono-pickball/test/expected-user-guard.test.ts`、`local-import.test.ts`、`matchmaker-slots.test.ts`） | 後端單元測試在較慢的開發機上連跑兩次全數通過 | **修改前**：coordinator 2026-12-10 實測為 3 failed（`expected-user-guard.test.ts` 5327／5088／5027 ms），負載下曾 6 failed；apply 3.1 另以單檔 `pnpm --filter ./hono-pickball test --run test/expected-user-guard.test.ts --reporter=verbose` 實跑一次並照實記錄。**修改後**：本 repo 沒有其他重負載指令同時執行時，`pnpm test:api --run --reporter=verbose` 前景連跑兩次 → 計入的兩次皆 **29 檔／244 測試全數執行且全過**，無 `Test timed out`；若某次因 pool 啟動失敗（如 `bad port`）使測試檔整檔未執行，該次不計入，照實記錄後補跑，但未計入的那一次已執行的測試仍須 0 failed、沒有 `Test timed out`；記錄每一次的 Duration 與最慢 it 的名稱與耗時（含未計入的那一次） | 環境性紅燈的修正（非 TDD）：逾時類問題一次通過不算數，所以連跑兩次 | unit |
| 指令驗收：逾時設定只出現在設定層 | 逾時上限只在設定層設定一次 | `git grep -n -E "testTimeout\|hookTimeout\|setConfig" -- hono-pickball/vitest.config.ts hono-pickball/test` → 恰一筆：`hono-pickball/vitest.config.ts` 的 `testTimeout: 30_000,` | regression guard：防止日後在個別測試檔另設逾時 | integration |

### Requirement: 核心套件測試的逾時上限與後端一致

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 核心套件全套既有測試（重點：`packages/pickball-core/test/module-boundary.test.ts` 的 it「每個核心模組可在沒有瀏覽器全域的 node 環境載入」） | 核心套件單元測試全數通過 | **修改前**：apply 1.1 實跑（外部負載 100%）→ `Tests 1 failed \| 35 passed (36)`，該 it 9615 ms，`Error: Test timed out in 5000ms.`；閒置時原本通過（runbook 起點基線 13／36）。**不為了再看一次紅燈而重跑。** **修改後**：`pnpm --filter ./packages/pickball-core test --run` → **13 檔／36 測試全過**，記錄該 it 耗時與當下 CPU 負載 | 環境性紅燈的修正（非 TDD）：失敗由負載造成，修的是測試設定本身 | unit |
| 指令驗收：核心套件的逾時設定只出現在設定層 | 核心套件的逾時上限只在設定層設定一次 | `git grep -n -E "testTimeout\|hookTimeout\|setConfig" -- packages/pickball-core/vitest.config.ts packages/pickball-core/test` → 恰一筆：`packages/pickball-core/vitest.config.ts` 的 `testTimeout: 30_000,` | regression guard：防止日後在個別測試檔另設逾時 | integration |

### Requirement: repo 內的文字檔一律以 LF 取出

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 指令驗收：新 clone 的換行 | 新的 Windows clone 以 LF 取出 | 在 repo 外暫存目錄執行 `git clone -q -c core.autocrlf=true --branch change/windows-test-compat <主 repo> <暫存目錄>/new` → `git -C <暫存目錄>/new ls-files --eol \| grep -c "w/crlf"` 輸出 `0` | 不適用 TDD（repo 設定檔）；以實際 clone 驗證 `eol=lf` 優先於 `core.autocrlf` | integration |
| 指令驗收：既有 CRLF 工作樹的重新取出 | 既有的 CRLF 工作樹重新取出一次後改為 LF | `git clone -q -c core.autocrlf=true --branch main <主 repo> <暫存目錄>/old` → `w/crlf` 筆數 > 0（重現問題，記錄數字）→ `git -C …/old switch -q change/windows-test-compat` → 記錄 `w/crlf` 筆數（預期仍 > 0，照實記錄）→ `git -C …/old rm -r --cached -q .` 與 `git -C …/old reset --hard -q` → `w/crlf` 筆數為 `0`。**只在暫存 clone 內執行，用完刪除** | 不適用 TDD；寫進 `CLAUDE.md` 的步驟必須先實測 | integration |
| 指令驗收：renormalize 為 no-op | 加入 .gitattributes 不改動既有檔案 | 新增 `.gitattributes` → `git add .gitattributes` → `git add --renormalize .` → `git status --porcelain` 恰為 `A  .gitattributes`；`git ls-files --eol` 中不是 `i/lf w/lf` 的項目，與 apply 1.1 記錄的清單（7 筆 `i/none`、7 筆 symlink）逐筆相同 | 不適用 TDD；確認 index 沒有被改寫 | integration |

### Requirement: Windows 開發環境的注意事項記載於 CLAUDE.md

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 文件核對：三份 CLAUDE.md | CLAUDE.md 記載 Windows 注意事項與後端逾時規則 | root `CLAUDE.md`「執行環境注意」有「Windows 開發機」一條，含換行（附重新取出步驟）、pnpm 須在 repo 內執行、後端測試較慢與 `testTimeout`、路徑分隔符、後端測試偶發 `bad port`（成因、判斷方式、處置）、子程序不要以 `pnpm` 為執行檔啟動（第六點，5.8 gate 後追加）六點；`hono-pickball/CLAUDE.md`「測試慣例」有逾時一條（30 秒的理由、不得逐檔另設、`hookTimeout` 維持預設的理由）；`packages/pickball-core/CLAUDE.md`「測試」有逾時一條（30 秒、不得逐檔另設）；`git grep -n "testTimeout" -- CLAUDE.md hono-pickball/CLAUDE.md packages/pickball-core/CLAUDE.md` 三檔皆有命中；三檔其餘段落 `git diff` 無改動 | 不適用 TDD（文件） | integration |

### Requirement: 測試工具啟動子程序的方式須可在 Windows 執行（5.8 gate 後新增）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| E2E 冒煙 1（`tests/e2e/specs/api-health.spec.ts`，chromium） | E2E 的 globalSetup 在 Windows 上完成 migration 與 seed | **修改前**：coordinator 5.8 gate 實跑，globalSetup `Error: spawnSync pnpm ENOENT`，0 個測試執行（design Context 第 13 列；不重跑）。**修改後**：`PLAYWRIGHT_HTML_OPEN=never pnpm --filter ./nextjs-pickball exec playwright test --project=chromium --reporter=line tests/e2e/specs/api-health.spec.ts` → globalSetup 完成、exit 0 | 環境性紅燈的修正（非 TDD）：修的是測試工具的啟動方式 | e2e |
| E2E 冒煙 2（`tests/e2e/user-data/scoreboard-sync.spec.ts` 的 test「清空使用者資料後仍為登入態且雲端為初始比分」，user-data） | 清空測試帳號資料的 helper 在 Windows 上可執行 | **修改後**：`PLAYWRIGHT_HTML_OPEN=never pnpm --filter ./nextjs-pickball exec playwright test --project=user-data --reporter=line tests/e2e/user-data/scoreboard-sync.spec.ts -g "清空使用者資料後仍為登入態且雲端為初始比分"` → 1 passed、exit 0 | 環境性紅燈的修正（非 TDD）：這台機器的外層 PATH 有 Volta 的 `pnpm.exe`，修改前未必會紅，不另外製造紅燈 | e2e |
| 指令驗收：子程序不經 pnpm 與 shell | 子程序不經 pnpm 與 shell 啟動 | `git grep -n -E '"pnpm"\|shell:\|execSync\(' -- hono-pickball/scripts nextjs-pickball/tests/e2e/helpers` → 無輸出 | regression guard：防止日後改回 `execFileSync("pnpm")` | integration |
| 指令驗收：seed 指令直接執行 | （既有 `auth`「seed 腳本只寫本機 D1」與 `dev-workflow`「seed 指令可在本機建立可登入的測試帳號」的指令部分） | `pnpm --filter ./hono-pickball db:migrate:local`、`pnpm --filter ./hono-pickball db:seed:local` 各一次 → exit 0 | regression guard：seed 腳本改了子程序的啟動方式 | integration |
| `hono-pickball/test/seed-test-account.test.ts`（既有，名稱與斷言不動） | （既有 `auth` 的三個 seed Scenario） | `pnpm --filter ./hono-pickball test --run test/seed-test-account.test.ts` → 全過 | regression guard：只涵蓋 SQL 產生，不涵蓋子程序 | unit |

### Requirement: Windows 上執行 E2E 的注意事項記載於 CLAUDE.md（5.8 gate 結果入帳時新增）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 文件核對：root `CLAUDE.md` 的「E2E」一點 | CLAUDE.md 記載 Windows 上執行 E2E 的注意事項 | root `CLAUDE.md`「Windows 開發機」有「E2E」一點，含五項：`--workers=2`（firefox 96 failed → 0 failed）；Windows 版 WebKit 的 renderer crash，5 個已知失敗以檔名與行號列出（`webkit`、`mobile-safari`），行號註明以 2026-12-10 為準，並與 mobile-chrome 降 workers 即過的逾時區分，註明不是產品錯誤、macOS 不受影響、不得為此改產品或測試；`next dev` 在請求不存在網址後持續吃 CPU（是否只發生在 Windows 尚未驗證）、這類測試排到最後以 `--workers=1` 跑、跑過後下一輪前先重啟 dev server、強制結束後重啟前清 `nextjs-pickball/.next`；`PLAYWRIGHT_HTML_OPEN=never`；seed 偶發 `fetch failed` 重跑即可。數字與 tasks 5.8 紀錄一致；不含 Google Fonts 500。`git grep -n -E "workers=2\|mobile-safari\|PLAYWRIGHT_HTML_OPEN=never\|\.next" -- CLAUDE.md` 四個字樣皆有命中；該 commit 的 diff 只有「Windows 開發機」條目內新增的這一點 | 不適用 TDD（文件） | integration |

### Requirement: E2E 登入夾具（MODIFIED，5.8 gate 後）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 既有 `tests/e2e/user-data/scoreboard-sync.spec.ts` 的 test「清空使用者資料後仍為登入態且雲端為初始比分」（即冒煙 2） | 清空使用者資料不影響登入態（既有 Scenario，標題與驗收錨點不動） | 同冒煙 2 → 1 passed | regression guard：MODIFIED 只改寫死的指令字樣，行為不變 | e2e |
| 文件核對：MODIFIED 只改一句 | （全條） | 以 `diff` 比對主 spec 現行全文與 delta 的 MODIFIED 全文，只有 `clearTestAccountUserData()` 啟動方式那一行不同 | 不適用 TDD（spec 文字） | integration |

### 指令驗收（實作期間，不跑 E2E；4b.6 的兩個冒煙為 coordinator 授權的例外）

| 項目 | 指令 | 預期 |
|---|---|---|
| 型別 | `pnpm -r exec tsc --noEmit`、`pnpm --filter ./hono-pickball typecheck`、`pnpm --filter ./packages/pickball-core typecheck` | 三段皆 exit 0（`hono-pickball/vitest.config.ts` 與 `packages/pickball-core/vitest.config.ts` 不在任何 tsconfig 的 include 內，型別檢查涵蓋不到；以各自的測試能載入設定來驗證） |
| 改動檔 lint | `pnpm --filter ./nextjs-pickball exec eslint components/guide/client-data-imports.test.ts tests/e2e/helpers/test-account.ts tests/e2e/helpers/user-data.ts` | 0 errors（兩個 E2E helper 為 5.8 gate 後納入） |
| 全套 lint | `pnpm lint` | errors／warnings 與 apply 1.1 相同（基線 0／3） |
| 核心 | `pnpm --filter ./packages/pickball-core test --run` | 13 檔／36 測試全過（修改前 apply 1.1 在外部負載 100% 時為 1 failed） |
| E2E 載入 | `pnpm --filter ./nextjs-pickball exec playwright test --list` | `Total: 1144 tests in 53 files`，與 apply 1.1 相同 |
| 範圍 | `git diff main --stat` | 只有 `hono-pickball/scripts/seed-test-account.ts`、`nextjs-pickball/tests/e2e/helpers/test-account.ts`、`nextjs-pickball/tests/e2e/helpers/user-data.ts`、`.gitattributes`、`CLAUDE.md`、`hono-pickball/CLAUDE.md`、`packages/pickball-core/CLAUDE.md`、`hono-pickball/vitest.config.ts`、`packages/pickball-core/vitest.config.ts`、`nextjs-pickball/components/guide/client-data-imports.test.ts` 與本 change 的 openspec 目錄 |
| 產品零變動 | `git diff main --stat -- hono-pickball/src packages/pickball-core/src nextjs-pickball/app nextjs-pickball/components nextjs-pickball/hooks nextjs-pickball/lib nextjs-pickball/messages nextjs-pickball/i18n nextjs-pickball/middleware.ts` | 只有 `nextjs-pickball/components/guide/client-data-imports.test.ts` 一行 |
| 禁改路徑 | `git diff main -- openspec/specs openspec/schemas docs session-ops-runbook-p1-p7.md pnpm-lock.yaml package.json '**/package.json' nextjs-pickball/playwright.config.ts nextjs-pickball/vitest.config.ts AGENTS.md` | 無輸出 |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本 change 沿用既有 it 名稱，不得改名，故以中文原名標示；指令驗收列以「指令驗收：…」標示）
