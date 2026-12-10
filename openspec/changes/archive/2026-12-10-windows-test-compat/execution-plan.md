<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: windows-test-compat

## Mode

`subagent-driven`

各組實作**依序**派工（群組之間序列，不並行），每組一個全新 Implementer（D 組為 5.8 gate 後、E 組為 5.8 gate 結果入帳時追加）：

| 組 | tasks | 內容 | 範圍（只可新增或修改這些檔） |
|---|---|---|---|
| A | §2 | 前端守門測試的路徑正規化（環境性紅燈的修正，非 TDD） | 修改 `nextjs-pickball/components/guide/client-data-imports.test.ts` |
| B | §3、§3b | 後端與核心套件 vitest 逾時上限（環境性紅燈的修正，非 TDD；§3b 為 apply 1.1 後經 coordinator 裁定納入） | 修改 `hono-pickball/vitest.config.ts`、`packages/pickball-core/vitest.config.ts` |
| C | §4 | `.gitattributes` 與文件（不適用 TDD） | 新增 `.gitattributes`；修改 `CLAUDE.md`、`hono-pickball/CLAUDE.md`（只動 design D7 指定的兩處）；verify 第 1 輪 S4 後另加 `packages/pickball-core/CLAUDE.md`（D7 第 3 項） |
| D | §4b（另含 4.4） | E2E 子程序的啟動方式（環境性紅燈的修正，非 TDD；5.8 gate 後經 coordinator 裁定納入）與文件 | 修改 `hono-pickball/scripts/seed-test-account.ts`、`nextjs-pickball/tests/e2e/helpers/test-account.ts`、`nextjs-pickball/tests/e2e/helpers/user-data.ts`（design D10）；root `CLAUDE.md` 第六點與 `packages/pickball-core/CLAUDE.md` 句尾（D7） |
| E | §4c | root `CLAUDE.md` 的 E2E 注意事項（不適用 TDD；5.8 gate 結果入帳時經 coordinator 裁定納入，design D11） | 修改 `CLAUDE.md`（只在「Windows 開發機」第六點之後新增 design D7 的第七點「E2E」）；不改 `playwright.config.ts`、spec 檔與產品程式 |

依序的理由：C 組的文件要引用 A 組的寫法與 B 組的取值。

每組完成後跑 Stage 1 → Stage 2；各組都過後，由 Final Code Review 一次看完整個 diff（D 組完成後對 `4d99aa5c..HEAD` 的增量再複審一次）。

分工：
- leader 自己執行：§1（對齊與查證）、5.1～5.7。
- coordinator 執行：5.8（E2E gate，兼 Windows E2E 基線）、5.9（verify）、5.10（合併封存）。

其他約束：
- **不用 git worktree**：在主 repo 的 `change/windows-test-compat` 分支進行（environment.md）。
- **沒有 TDD 的 RED**（design D8）：A、B、D 組（D 組的子程序修正）是「環境性紅燈的修正（非 TDD）」，C 組、D 組的文件與 E 組「不適用 TDD」。**不得偽造紅燈。**
- **實作期間不執行 E2E**：任何角色都不跑 `playwright test`（`--list` 除外）。唯一例外是 tasks 4b.6 的兩個冒煙，由 leader 執行（coordinator 授權）。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 分層、實作期間不執行 E2E、重負載規則、標註、範圍、授權改動的既有測試）。
2. **test-plan.md**：檔頭全部說明，加上該組對應段落全文。
   - A：「單元測試不依賴作業系統的路徑分隔符」表。
   - B：「後端測試的逾時上限須涵蓋較慢的開發機」表與「核心套件測試的逾時上限與後端一致」表。
   - C：「repo 內的文字檔一律以 LF 取出」中「加入 .gitattributes 不改動既有檔案」一列，以及「Windows 開發環境的注意事項記載於 CLAUDE.md」表。
   - E：「Windows 上執行 E2E 的注意事項記載於 CLAUDE.md」表。
3. **相關 spec 片段**（`openspec/changes/windows-test-compat/specs/dev-workflow/spec.md`）：
   - A：「單元測試不依賴作業系統的路徑分隔符」全文。
   - B：「後端測試的逾時上限須涵蓋較慢的開發機」與「核心套件測試的逾時上限與後端一致」全文。
   - C：「repo 內的文字檔一律以 LF 取出」與「Windows 開發環境的注意事項記載於 CLAUDE.md」全文。
   - E：「Windows 上執行 E2E 的注意事項記載於 CLAUDE.md」全文。
4. **相關 design 片段**：
   - 共同：Context 表、Goals、Non-Goals、Decision D8、「既有測試檔變動清單」、「其他改動檔」、Risks 全文。
   - A：Decision D1、D2。
   - B：Decision D3、D3b、D4。
   - C：Decision D5、D6、D7（D7 的兩段文件草稿逐字貼上）。
   - E：Context 第 14～17 列、Decision D7 的第七點草稿、D11。
5. **既有介面**（指定以 Read 讀完的絕對路徑）：
   - A：
     - `C:/Users/user/Desktop/project/hono-nextjs-pickball/nextjs-pickball/components/guide/client-data-imports.test.ts`（全檔）
     - `C:/Users/user/Desktop/project/hono-nextjs-pickball/nextjs-pickball/i18n/hardcodedHan.test.ts`（第 10～20、95～120 行，`split(sep).join("/")` 先例）
     - `C:/Users/user/Desktop/project/hono-nextjs-pickball/nextjs-pickball/components/quiz/question-bank-imports.test.ts`（第 30～45 行）
   - B（§3b 另讀 `C:/Users/user/Desktop/project/hono-nextjs-pickball/packages/pickball-core/vitest.config.ts` 全檔與 `packages/pickball-core/test/module-boundary.test.ts` 第 55～75 行）：
     - `C:/Users/user/Desktop/project/hono-nextjs-pickball/hono-pickball/vitest.config.ts`（全檔）
     - `C:/Users/user/Desktop/project/hono-nextjs-pickball/hono-pickball/test/apply-migrations.ts`（全檔）
     - `C:/Users/user/Desktop/project/hono-nextjs-pickball/hono-pickball/test/expected-user-guard.test.ts`（第 190～240 行，慢 it 的形狀）
   - C：
     - `C:/Users/user/Desktop/project/hono-nextjs-pickball/CLAUDE.md`（「執行環境注意」整節）
     - `C:/Users/user/Desktop/project/hono-nextjs-pickball/hono-pickball/CLAUDE.md`（「測試慣例」整節）
     - §2、§3 完成後的 `client-data-imports.test.ts` 與 `hono-pickball/vitest.config.ts`（確認文件描述與實作一致）
6. **「不給你」清單**：其他組的 tasks 與 design 片段、其他 capability spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change（含 `scoreboard-wake-lock`）、`docs/**`、`session-ops-runbook-p1-p7.md`。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `C:/Users/user/Desktop/project/hono-nextjs-pickball`，分支 `change/windows-test-compat`（environment.md）。禁止 `git worktree add`（5.6 的暫存 clone 是 leader 的 `git clone`，不是 worktree，且不在 subagent 範圍）、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **本機為 Windows（Git Bash 與 PowerShell）**。
   - subagent 的 shell cwd 每次呼叫都會重設，**每一個指令都以 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && …` 開頭**，在同一個呼叫內執行。
   - **不得在 repo 外的 cwd 執行 pnpm**：corepack 會換成 pnpm 12.9.1，並以 `ERR_PNPM_BAD_PM_VERSION` 失敗。
   - 單檔測試：前端 `pnpm --filter ./nextjs-pickball test --run <相對 nextjs-pickball 的路徑>`；後端 `pnpm --filter ./hono-pickball test --run <相對 hono-pickball 的路徑>`。**`--run` 前不可加 `--`**，否則 vitest 收不到路徑，會跑完整套。

b. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`，只允許 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball exec playwright test --list`（必須維持 `Total: 1144 tests in 53 files`）。

c. **沒有 TDD 的 RED**：
   - A、B 組標「環境性紅燈的修正（非 TDD）」：修改前先實跑一次單檔，照實記錄失敗訊息或通過結果；修改後再跑同一指令並記錄。
   - **不得把修改前的失敗稱為 TDD 的 RED。**
   - **不得以暫改斷言、縮短逾時、改回 CRLF、暫時改實作再改回等 mutation 方式製造或宣稱紅燈。**
   - B 組單檔若沒有重現逾時，照實記錄「單檔通過」，**不得為了看到紅燈而反覆重跑**。
   - B 組 §3b 的修改前紀錄沿用 leader 在 1.1 已實跑的那一次（1 failed，9615 ms），**不重跑修改前的核心套件**。
   - C 組標「不適用 TDD」。

d. **commit**：
   - 逐 task 一個 commit：A 組 `test:`、B 組 `test:`、C 組 `.gitattributes` 用 `chore:`、D 組程式用 `fix:`、文件用 `docs:`。REFACTOR 若為 skipped 就不 commit。
   - Conventional Commits，繁體中文。
   - **不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。
   - 註解只寫「為什麼」，繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。

e. **範圍**：
   - 改動 MUST 落在該組「範圍」欄的檔案內，逐字遵守 design 定稿（D1、D3、D5、D7）與 delta spec。
   - **it 名稱、期望值字面量、斷言、掃描範圍、測試數量一律不改。**
   - 既有測試只授權改 design「既有測試檔變動清單」所列各檔（A 組 `client-data-imports.test.ts`；5.8 gate 後 D 組另含兩個 E2E helper）。若其他測試因改動轉紅，停下回報 `BLOCKED`，不得改測試遷就。

f. **不動產品程式碼**：SHALL NOT 修改以下路徑下的任何非測試檔：
   - `nextjs-pickball/app`、`components`、`hooks`、`lib`、`messages`、`i18n`、`middleware.ts`
   - `hono-pickball/src`
   - `packages/pickball-core/src`

g. **不新增相依、不改其他設定**：SHALL NOT 改以下檔案：
   - `package.json`、`pnpm-lock.yaml`
   - `nextjs-pickball/vitest.config.ts`、`playwright.config.ts`（`packages/pickball-core/vitest.config.ts` 只授權 B 組在 §3b 加 `testTimeout` 與兩行註解）
   - 各 `tsconfig.json`、`wrangler.jsonc`
   - `AGENTS.md`、`README.md`

h. **型別與 lint**：
   - 型別以 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm -r exec tsc --noEmit` 的 exit code 為準（編輯器診斷不可信）；後端另跑 `pnpm --filter ./hono-pickball typecheck`。每個 commit 都必須 exit 0。
   - 前端改動檔 ESLint：`pnpm --filter ./nextjs-pickball exec eslint <檔案>`，0 errors。編輯時 hook 也會逐檔 lint，被擋時先讀 lint 輸出；編輯 `hono-pickball/` 或 root 檔案時出現 "File ignored" 屬正常。

i. **重負載指令一次只跑一個、前景執行**，不得背景並行。重負載指全套單元測試、全套 lint、build、dev server、E2E；單檔 vitest 不算。
   - subagent 只跑單檔測試，**不跑前端或後端全套**（由 leader 在 §5 執行）。
   - 清殘留 process 只 kill 路徑含 `hono-nextjs-pickball` 的 PID：以 `netstat -ano | findstr ":3005 :8787"` 與 PowerShell `Get-Process -Id <pid> | Select-Object Path` 確認。禁止依名稱整批 kill。

j. **git**：
   - repo 已設定 `core.autocrlf=false`、`core.eol=lf`，檔案一律 LF、UTF-8 無 BOM。**不得改任何 git 設定**（含 `.git/config`），不得把檔案存成 CRLF。以 PowerShell 寫檔時注意不要產生 CRLF 或 BOM。
   - `git add --renormalize .` **只允許 C 組在 4.1 執行一次**，執行後 `git status --porcelain` 必須恰為 `A  .gitattributes`；否則停下回報 `BLOCKED`，不得 commit 其他檔。
   - 禁止 `git worktree add`、切換分支、`git merge`、`git push`、`git commit --amend`、`--no-verify`、`git reset --hard`（暫存 clone 內的 5.6 由 leader 執行，不在 subagent 範圍）。

k. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）。後端測試在受限沙箱噴 `listen EPERM 127.0.0.1` 屬環境限制，放行後重跑。

l. SHALL NOT 改動 `openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`session-ops-runbook-p1-p7.md`、範圍外的任何檔案；SHALL NOT 執行 `openspec archive`。需要時回報 `BLOCKED` 或 `NEEDS_CONTEXT`。

m. **每次呼叫 Agent tool MUST 帶 `model` 與 `effort: "high"`**（使用者 2026-12-10 指示）。Implementer、Spec Reviewer 用 `sonnet`，Code-Quality、Final 用 `opus`；**不得使用 `fable`、`haiku`**。

n. 派出 subagent 之後，leader 不可結束回合。脈絡將盡時，就在派下一個角色**之前**乾淨停止，把狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model` 與 `effort: "high"`。

### Implementer

- **default_model**: `sonnet`（`effort: high`）
- **rationale**：各組的改動位置、字句與數值都已在 design 定稿，sonnet 足以照稿實作；使用者規定實作不得用 haiku、不得用 fable。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）。
  - A 組：修改後單檔仍失敗，或 diff 不是 `\` 造成的。
  - B 組：修改後單檔（或 §3b 的核心套件）出現 `Test timed out in 30000ms`，或 vitest 無法載入設定。
  - C 組：`git add --renormalize .` 後 porcelain 不只 `.gitattributes`。
- **self-review checklist**（結果記入該組最後一個 task 的紀錄）：
  - [ ] `git diff main --stat` 的檔案 ⊆ 該組範圍（外加前組已合法改動的檔案與 openspec 目錄）
  - [ ] A：修改前、後單檔實跑紀錄齊全（前 `1 failed`、後 `1 passed`）；`git diff main -- nextjs-pickball/components/guide/client-data-imports.test.ts` 只有 design D1 的三處（匯入、新函式、兩個呼叫點）
  - [ ] B：修改前單檔實跑紀錄（照實）與修改後單檔 passed；`git diff main -- hono-pickball/vitest.config.ts` 只有 `testTimeout` 一行加兩行註解；test-plan「逾時上限只在設定層設定一次」的 `git grep` 恰一筆；§3b：修改後核心套件 13／36 全過，`git diff main -- packages/pickball-core/vitest.config.ts` 只有 `testTimeout` 一行加兩行註解，test-plan「核心套件的逾時上限只在設定層設定一次」的 `git grep` 恰一筆
  - [ ] C：`.gitattributes` 與 design D5 逐字相同、LF 結尾；renormalize 後 porcelain 恰為 `A  .gitattributes`；`git diff main -- CLAUDE.md hono-pickball/CLAUDE.md packages/pickball-core/CLAUDE.md` 只有 D7 指定的三處新增（第三處為 verify 第 1 輪 S4 納入）
  - [ ] E：`git diff` 只有 root `CLAUDE.md`「Windows 開發機」第六點之後新增的「E2E」一點，與 D7 草稿相同、不超過約 12 行；test-plan 的 `git grep` 四個字樣皆命中
  - [ ] D：三處皆為 `execFileSync(process.execPath, …)`，`cwd` 為後端目錄、`stdio` 與錯誤處理不變；`git grep -n -E '"pnpm"|shell:|execSync\(' -- hono-pickball/scripts nextjs-pickball/tests/e2e/helpers` 無輸出；`package.json`、`playwright.config.ts`、spec 檔未改
  - [ ] tsc exit 0；前端改動檔 ESLint 0 errors；`--list` 為 1144／53

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`（`effort: high`）
- **rationale**：對照 delta Scenario、test-plan 與範圍檢查越界與遺漏，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上就回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 該組每個 Scenario 與 test-plan 列都有對應的改動或紀錄，數值為 `30_000`、`* text=auto eol=lf`
  - [ ] 標註誠實：沒有把修改前的失敗稱為 TDD 的 RED，沒有 mutation 偽造；B 組單檔未重現逾時時照實記錄
  - [ ] 沒有做 spec 沒要求的事：沒有改其他測試檔、沒有加 `hookTimeout`、沒有逐檔 `vi.setConfig`、沒有共用 helper、沒有改 git 設定、沒有改 `AGENTS.md` 或 README
  - [ ] A 組：期望值字面量、it 名稱、斷言不變
  - [ ] E 組：「E2E」一點的五項逐項對照 delta「Windows 上執行 E2E 的注意事項記載於 CLAUDE.md」；數字（4 workers、96 failed → 0 failed、5 個測試的檔名與行號、8 個 i18n 測試、約 20 次 1 次）與 design Context 第 14～17 列一致；沒有寫進 Google Fonts 500 或未驗證的推測
  - [ ] D 組：三處的參數與 design D10 表逐項相同；delta MODIFIED「E2E 登入夾具」與主 spec 現行全文只差那一句；ADDED 子程序那一條與實作一致
  - [ ] C 組：三份 `CLAUDE.md`（第三份 `packages/pickball-core/CLAUDE.md` 為 verify 第 1 輪 S4 納入）的六點（第五點 `bad port` 為 5.3 後追加；第六點子程序屬 D 組，5.8 gate 後追加）與逾時規則逐點對照 delta「Windows 開發環境的注意事項記載於 CLAUDE.md」；數字（5.3 秒、約 6 分鐘、30 秒、12.9.1）與 design Context 一致；文件內的重新取出步驟與 5.6 實測的指令相同（5.6 在 C 組之後執行，Final Reviewer 複核）
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`（`effort: high`）
- **rationale**：路徑正規化在 POSIX／Windows 兩邊的語意、vitest 設定在 workerd pool 中是否生效、`.gitattributes` 規則的優先順序都容易藏邊界錯誤，用最強模型。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] A：`toPosixPath` 在 POSIX 上是 no-op；遞迴 `listSourceFiles` 傳入 `/` 分隔的路徑後，`resolve(process.cwd(), …)` 在 Windows 仍正確；`toProjectPath` 的 `@/` 分支未被改動；沒有誤改 `isClientFile`、`findGuideDataValueImports`
  - [ ] A：寫法與 `hardcodedHan.test.ts` 的 `split(sep).join("/")` 一致，tab 縮排、雙引號、分號，註解為繁體中文且只寫原因
  - [ ] B：`testTimeout` 位於 `test` 區塊（不是 `cloudflareTest()` 的選項），2 空白縮排、數字分隔底線；註解只寫原因，與 design D3 的兩行一致；§3b 的 `testTimeout` 位於核心 `test` 區塊、既有註解未動，註解與 design D3b 的兩行一致
  - [ ] C：`.gitattributes` 規則順序正確（`*` 在前、`binary` 在後，後者覆寫前者）；`binary` 巨集語意正確；沒有把 `svg`、`snap`、`sh` 誤標為 binary
  - [ ] C：文件的指令可直接複製執行，且只寫已驗證的事實
  - [ ] D：命令注入面——SQL、路徑只出現在參數陣列，沒有任何字串交給 shell；錯誤訊息不洩漏測試帳號 email、密碼或 SQL（`user-data.ts` 的 catch 不帶指令全文；`test-account.ts` 的錯誤僅含路徑）；Windows 與 macOS 上 `process.execPath` 與進入點路徑的解析正確
- **SHALL NOT**：重新爭論 design 已定的取捨（30 秒、不設 `hookTimeout`、不抽共用 helper、不處理 D2 排除項、binary 清單）。風格分歧時，既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`（`effort: high`）
- **when**：§2～§4 勾完、5.1～5.6 指令驗收完成後一次。
- **review checklist**：
  - [ ] `git diff main...HEAD --stat` ⊆ proposal Impact 的 10 檔加本 change 的 openspec 目錄；主 spec、schemas、`docs/`、runbook、lockfile、`package.json`、其他 vitest／playwright 設定、`AGENTS.md`、README、產品程式碼都沒有改動
  - [ ] 各組彼此一致：`CLAUDE.md` 描述的寫法（`split(sep).join("/")`）、數值（30 秒，後端與核心）與重新取出步驟，分別與 A 組實作、B 組兩個設定、5.6 實測指令相同
  - [ ] 5.2～5.4 的數字：前端 259／1620 全過、後端兩次 29／244 全過、核心 13／36；`--list` 1144／53
  - [ ] delta spec 與實作一致；ADDED 七條本文皆 ≤ 500 字（MODIFIED「E2E 登入夾具」除外，design D9）；MODIFIED 與主 spec 只差一句；tasks 的「環境性紅燈的修正（非 TDD）」「不適用 TDD」標註與紀錄一致，沒有 RED／GREEN 的 TDD 宣稱
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus`（仍帶 `effort: high`）重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**（以下情況都停止並回報 coordinator）：
  - 1.2 發現行號、`git ls-files --eol` 統計或 `node:path` 盤點與 design Context／D2 不符 → 不得自行改寫 design 或 delta。
  - A 組修改後前端全套（5.2）出現 `client-data-imports.test.ts` 以外的失敗 → 範圍變更。
  - 5.3 任一次仍有逾時，或最慢 it 超過 15 秒（上限的一半）→ 不得自行加大上限或改測試。
    - **本次例外（coordinator 2026-12-10 裁定）**：15 秒門檻以「沒有其他負載」為前提；本次外部負載 100%，所以兩次皆 0 failed 即可繼續，最慢 it 超過 15 秒只照實記錄數字與 CPU 負載。任何一次有 failed 仍停下回報。
  - §3b 修改後核心套件仍有失敗 → 不得自行加大上限或改測試。
  - 5.2 前端出現失敗 → 停下回報，並區分 vitest 的 `Test timed out in 5000ms`、testing-library 的 `waitFor`／`findBy` 逾時或其他原因（前端 vitest 設定不在授權範圍）。
  - `git add --renormalize .` 改動了 `.gitattributes` 以外的檔案 → 不得 commit。
  - 5.6 新 clone 仍有 `w/crlf`，或重新取出步驟無效 → 不得把未驗證的步驟寫進文件。
  - 需要動到範圍外檔案、產品程式碼或 git 設定 → 範圍變更。

## Model selection principle

用能勝任該角色的最弱模型：Implementer 與 Spec Reviewer 用 `sonnet`，Code-Quality 與 Final 用 `opus`。**任何情況不得使用 `fable`，也不使用 `haiku`。** 每次 Agent 呼叫明確帶 `model` 與 `effort: "high"`。
