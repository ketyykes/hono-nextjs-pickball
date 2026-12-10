<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: windows-test-compat

> **本專案不使用 git worktree 實作**（`followup-runbook-f1-f4.md`「沿用的使用者硬規則」第 5 條；`session-ops-runbook-p1-p7.md` 裁決 D6 沿用）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
>
> 禁止事項：
> - SHALL NOT `git worktree add`。唯一例外：coordinator 在 5.8 為對照 `main` 建立 repo 外的暫存複本，只供對照、不在其中實作，用完 `git worktree remove`。
> - SHALL NOT 自行切換分支、`git merge`、`git push`。合併由 coordinator 於驗收後執行。
>
> 5.6 的暫存 clone 由 leader 以 `git clone` 建在 repo 外（`C:/Users/user/AppData/Local/Temp/wtc-eol-check`），不是 worktree，用完即刪。

## Branch

- **Branch name**: `change/windows-test-compat`
- **Base branch**: `main`

> 依 runbook「每個 change 的流程」：本 change 的 artifact 先 commit 進 `main`，再由 coordinator 從該 commit 建立並切換分支。leader 啟動時不要重建分支。
>
> propose 撰寫時 `main` HEAD 為 `37405824b7c9ffb4753a8eedc91f0f9f331f59b4`（「docs: runbook 修正 P0 現況的路徑字樣」）。design「Context」的行號皆以此為準，apply 1.2 會以分支起點重新核對。

## Setup commands

本機為 Windows（Git Bash 與 PowerShell）。以下每一行都在 repo 內執行（Git Bash）。subagent 的 cwd 每次呼叫都會重設，所以每個呼叫都以 `cd` 開頭。

第一段由 coordinator 執行，其餘由 leader 執行（tasks 1.1）：

```bash
# coordinator（artifact commit 進 main 之後執行一次）
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git switch -c change/windows-test-compat main

# leader
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && netstat -ano | findstr ":3005 :8787"   # 有 listener 時以 PowerShell Get-Process -Id <pid> 確認路徑含本 repo 才 kill
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git status --porcelain                 # 必須為空
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git branch --show-current              # 必須為 change/windows-test-compat
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git config core.autocrlf                # 必須為 false
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git config core.eol                     # 必須為 lf
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm install
# 以下重負載一次一個、前景執行
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm -r exec tsc --noEmit
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./hono-pickball typecheck
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./packages/pickball-core typecheck
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm lint
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./packages/pickball-core test --run
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball exec playwright test --list
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git ls-files --eol | grep -v "i/lf.*w/lf"
```

基線刻意不重跑前端與後端全套（tasks 1.1、1.2 ①）。修改前的數字沿用 runbook 起點基線；修改後的全套在 §5 跑（後端連跑兩次）。

## Verification

- **Baseline tests**：
  - **runbook 起點基線**（coordinator 2026-12-10 於 `main@3ce367f0` 實測，Windows、LF 取出後，引用不重量）：
    - FAIL：前端 259 檔／1620 測試，1 failed（`components/guide/client-data-imports.test.ts`）。
    - FAIL：後端 29 檔／244 測試，3～6 failed（逾時；閒置時 3 個，皆在 `test/expected-user-guard.test.ts`，5327／5088／5027 ms），整套 Duration 364 秒。
    - PASS：核心 13 檔／36 測試全過。
    - tsc 三段 exit 0；lint 0 errors／3 warnings。
    - `playwright test --list` 為 `Total: 1144 tests in 53 files`。
    - `validate --all --strict` 0 ERROR／150 WARNING。
  - **propose 時實測**（2026-12-10，`main@37405824`）：
    - `pnpm --filter ./nextjs-pickball test --run components/guide/client-data-imports.test.ts`：**FAIL**，`Tests 1 failed (1)`，diff 為 `"file": "components\\guide\\TocBar.tsx"`，Duration 62.88 秒。
    - `git ls-files --eol`：1927 筆 `i/lf w/lf`、7 筆 `i/none w/none`、7 筆 `i/ w/none`（symlink）；沒有 `i/crlf`、`i/mixed`。
    - `git config --show-origin`：`core.autocrlf=true` 來自 `C:/Program Files/Git/etc/gitconfig`（系統層），`.git/config` 覆寫為 `false`；`core.eol=lf`、`core.symlinks=false` 在 `.git/config`。
    - `DO_NOT_TRACK=1 openspec validate windows-test-compat --strict`：valid（`--json` 的 issues 為空）。
    - scratchpad 複本內 `openspec archive windows-test-compat -y`：`+ 4, ~ 0, - 0, → 0`。封存後 `validate --specs --strict` 仍為 0 ERROR／150 WARNING；`dev-workflow` 以 python 計數法回報無重複，Requirement 27 → 31、Scenario 71 → 80。（以上為 propose 時 delta 4 條／9 個 Scenario 的模擬值；之後加入核心套件一條，verify 第 1 輪時 delta 為 5 條／11 個 Scenario，封存預期為 `+ 5`、Requirement 27 → 32、Scenario 71 → 82；5.8 gate 後 delta 為 ADDED 6 條／14 個 Scenario 加 MODIFIED 1 條，封存預期為 `+ 6, ~ 1`、Requirement 27 → 33、Scenario 71 → 85；5.8 gate 結果入帳後 delta 為 ADDED 7 條／15 個 Scenario 加 MODIFIED 1 條，scratchpad 複本實測 `+ 7, ~ 1`、Requirement 27 → 34、Scenario 71 → 86，封存前後皆 0 ERROR／150 WARNING。基數以封存當時主 spec 的實測為準，見 tasks 5.10。）
    - `git diff 3ce367f0 37405824 --stat -- nextjs-pickball hono-pickball packages`：無輸出。
  - **apply 1.1 實測**（2026-12-10，`change/windows-test-compat@ff6ef06b`；另一個專案的算圖使 CPU 負載 100%，`video-studio` 相關 process 38 個，本 repo 無其他重負載）：
    - 分支 `change/windows-test-compat`；porcelain 為空；`core.autocrlf=false`、`core.eol=lf`；`:3005`／`:8787` 無 listener；`pnpm install` 為 Already up to date，之後 porcelain 仍為空。
    - PASS：`pnpm -r exec tsc --noEmit` exit 0（232 秒）；`pnpm --filter ./hono-pickball typecheck` exit 0（84 秒）；`pnpm --filter ./packages/pickball-core typecheck` exit 0（45 秒）。
    - PASS：`pnpm lint` exit 0，0 errors／3 warnings（`hooks/useQuiz.ts:34`、`hooks/useRosterStore.ts:137`、`hooks/useScoreboardStore.ts:65`，皆 `no-unused-vars`），408 秒。
    - FAIL：`pnpm --filter ./packages/pickball-core test --run`：`Test Files 1 failed | 12 passed (13)`、`Tests 1 failed | 35 passed (36)`，Duration 19.80s；`test/module-boundary.test.ts` 的 it「每個核心模組可在沒有瀏覽器全域的 node 環境載入」9615 ms，`Error: Test timed out in 5000ms.`。外部負載 100% 下取得；runbook 起點基線在較低負載時為 13／36 全過。依 coordinator 裁定納入本 change（design D3b、tasks §3b），不再算「不符而停下」。
    - PASS：`pnpm --filter ./nextjs-pickball exec playwright test --list` → `Total: 1144 tests in 53 files`。
    - `git ls-files --eol`：共 2005 筆；1991 筆 `i/lf w/lf`（propose 時 1927，差額為之後 commit 進 `main` 的 openspec 文件）；非 `i/lf w/lf` 的 14 筆與 design Context 第 8 列逐筆相同：7 筆 `i/none w/none`（`hono-pickball/README.md`、`nextjs-pickball/.node-version`、`nextjs-pickball/public/{file,globe,next,vercel,window}.svg`）、7 筆 `i/ w/none`（`.claude/skills/` 下 `next-cache-components-adoption`、`next-cache-components-optimizer`、`next-dev-loop`、`next-partial-prefetching-adoption`、`vercel-react-best-practices`、`vercel-react-view-transitions`、`web-design-guidelines`）。
    - 前端與後端全套不在此重跑（tasks 1.1、1.2 ①）。
- **完成後預期值**（供 §5 對照）：
  - 前端 **259 檔／1620 測試全過**。
  - 後端 **29 檔／244 測試全過，連跑兩次**（pool 啟動失敗使測試檔整檔未執行的那一次不計入，見 tasks 5.3）。
  - 核心 13／36 全過。
  - tsc 三段 exit 0；lint errors／warnings 與 1.1 相同。
  - `--list` `1144 tests in 53 files`（不變）。
  - `git ls-files --eol` 的非 `i/lf w/lf` 清單與 1.1 相同（另多 `.gitattributes` 一筆 `i/lf w/lf`）。
  - 封存後 `validate --specs --strict` 0 ERROR、WARNING 不多於 150。
- **Initial commit hash**：`ff6ef06b26397c5028cf96eb3bf8a837ed95dd5c`（分支起點，即 `main` HEAD「docs(openspec): propose live-board-share（P7）…」）
- **Worktree path** (absolute): `C:/Users/user/Desktop/project/hono-nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main`、經 coordinator 獨立驗證並 archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git switch main
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && rm -rf nextjs-pickball/.next
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git branch -d change/windows-test-compat
rm -rf C:/Users/user/AppData/Local/Temp/wtc-eol-check   # 5.6 若未清乾淨
```

## 注意事項

- **無新相依、無 migration、不改產品程式碼、不新增或刪除測試**。改動限 proposal Impact 所列 10 檔：
  - 修改 9 檔：`hono-pickball/scripts/seed-test-account.ts`、`nextjs-pickball/tests/e2e/helpers/test-account.ts`、`nextjs-pickball/tests/e2e/helpers/user-data.ts`（5.8 gate 後納入）、`nextjs-pickball/components/guide/client-data-imports.test.ts`、`hono-pickball/vitest.config.ts`、`packages/pickball-core/vitest.config.ts`（apply 1.1 後經 coordinator 裁定納入）、`CLAUDE.md`、`hono-pickball/CLAUDE.md`、`packages/pickball-core/CLAUDE.md`（verify 第 1 輪 S4 納入）。
  - 新增 1 檔：`.gitattributes`。
- **換行與編碼**：repo 已設定 `core.autocrlf=false`、`core.eol=lf`，檔案一律 LF、UTF-8 無 BOM，**不得改回，也不得改任何 git 設定**。以 PowerShell 寫檔時注意不要產生 CRLF 或 BOM。加入 `.gitattributes` 後本機設定仍保留（design D6）。
- **`git add --renormalize .` 只在 4.1 執行一次**，執行後 porcelain 必須恰為 `A  .gitattributes`。
- **指令位置**：所有 pnpm 指令都在 repo 內執行（`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && …`）。單檔測試為 `pnpm --filter ./<workspace> test --run <path>`，**`--run` 前不可加 `--`**。
- **型別**：`pnpm -r exec tsc --noEmit`（Stop hook 同款）不含 `packages/pickball-core/test/**` 與 `hono-pickball/test/**`，要另跑兩者的 `typecheck`。`hono-pickball/vitest.config.ts` 與 `packages/pickball-core/vitest.config.ts` 不在任何 tsconfig 的 include 內。以 exit code 為準，編輯器診斷不可信。本 change 預期每個 commit 都沒有型別錯誤；主 repo 的 Stop hook 會擋 tsc 紅燈。
- **重負載**（全套單元測試、全套 lint、build、preview、E2E、dev server）一次只跑一個、前景執行，不得背景並行。**後端全套對負載特別敏感**：5.3 連跑兩次前，先向 coordinator 確認沒有 E2E 或其他全套在跑，否則逾時數字無效。前端 dev server 在 **:3005**、後端在 **:8787**。
- **實作期間不執行 E2E**（使用者指示）：只做 `playwright test --list`；唯一例外是 tasks 4b.6 的兩個冒煙（coordinator 授權，dev server 由 coordinator 開著，不得停止或另起）。E2E 由 coordinator 在合併前一次跑（tasks 5.8），兼作 Windows 上的 E2E 基線。
- **清殘留 process**：`netstat -ano | findstr ":3005 :8787"` 找 PID，以 PowerShell `Get-Process -Id <pid> | Select-Object Path` 確認路徑含 `hono-nextjs-pickball` 才 kill；禁止依名稱整批 kill。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。後端測試在受限沙箱噴 `listen EPERM 127.0.0.1` 屬環境限制，放行後重跑。
- **build／preview**：本 change 不跑（產品與建置設定零變動）。
- **openspec**：apply 期間任何角色**不得執行 `openspec archive`**；封存由 coordinator 在合併後執行（tasks 5.10）。
