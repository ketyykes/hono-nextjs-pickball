<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: preflight-script

> **本專案不使用 git worktree 實作**（`followup-runbook-f1-f4.md`「沿用的使用者硬規則」第 5 條；`session-ops-runbook-p1-p7.md` 裁決 D6 沿用）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
>
> 禁止事項：
> - SHALL NOT `git worktree add`。唯一例外：coordinator 在 7.4 為對照 `main` 建立 repo 外的暫存複本，只供對照、不在其中實作，用完 `git worktree remove`。
> - SHALL NOT 自行切換分支、`git merge`、`git push`。合併由 coordinator 於驗收後執行。

## 前置條件：P0 `windows-test-compat` 已合併

本 change **假設 P0 `windows-test-compat` 已合併並封存**。未合併時，清單第 3 步（前端，路徑分隔符）與第 5 步（後端，逾時）在這台 Windows 機器上本來就紅，7.1 的預設模式實跑不可能通過，也無法判斷本 change 有無造成迴歸。

propose 撰寫時（`main@83dc8e67`）P0 **尚未合併**：`openspec/changes/windows-test-compat/` 仍在、root 沒有 `.gitattributes`、`hono-pickball/vitest.config.ts` 沒有 `testTimeout`。

檢查方式（tasks 1.1，任一項不符即停下回報 coordinator，不得開始 §2）：

```bash
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && ls -d openspec/changes/archive/*-windows-test-compat   # 必須恰一筆
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && ls -d openspec/changes/windows-test-compat              # 必須不存在
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && ls .gitattributes                                       # 必須存在
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git grep -n "testTimeout: 30_000" -- hono-pickball/vitest.config.ts   # 恰一筆
```

另須確認 runbook「起點基線」已回填 **P0 合併後**的前端、後端、核心數字；7.1 以它為對照基準。

## Branch

- **Branch name**: `change/preflight-script`
- **Base branch**: `main`

> 依 runbook「每個 change 的流程」：本 change 的 artifact 先 commit 進 `main`，再由 coordinator 從該 commit 建立並切換分支。leader 啟動時不要重建分支。依 runbook 的執行順序（P0 → P2 → P3 → P4），切分支時 `main` 應已包含 P0、P2、P3 的合併。
>
> propose 撰寫時 `main` HEAD 為 `83dc8e671cfa06597d4c63df5a76903dd4a773c2`（「docs(openspec): propose windows-test-compat（P0）」）。design「Context」的行號皆以此為準，apply 1.2 會以分支起點重新核對。

## Setup commands

本機為 Windows（Git Bash 與 PowerShell）。以下每一行都在 repo 內執行（Git Bash）。subagent 的 cwd 每次呼叫都會重設，所以每個呼叫都以 `cd` 開頭。

第一段由 coordinator 執行，其餘由 leader 執行（tasks 1.1）：

```bash
# coordinator（P0 合併封存、且本 change 的 artifact commit 進 main 之後執行一次）
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git switch -c change/preflight-script main

# leader
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && netstat -ano | findstr ":3005 :8787"   # 有 listener 時以 PowerShell Get-Process -Id <pid> 確認路徑含本 repo 才 kill
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git status --porcelain                 # 必須為空
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git branch --show-current              # 必須為 change/preflight-script
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git config core.autocrlf                # 必須為 false
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm install
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && node -v && pnpm -v && pnpm exec node -v
# 上方「前置條件」的四行檢查
```

基線刻意不重跑前端、後端全套與 tsc、lint：本 change 不動任何 workspace，修改前的數字沿用 runbook「起點基線」中 P0 合併後的回填值；修改後的全套由 7.1 的 `pnpm preflight` 一次跑完（第 1～5 步即 lint、tsc、前端、核心、後端）。

## Verification

- **Baseline tests**：
  - **propose 時實測**（2026-12-10，`main@83dc8e67`）：
    - root `package.json` 的 `scripts` 恰 10 個；root 沒有 `tsconfig.json`、ESLint 設定；`node_modules/` 只有 `.pnpm/`、`.modules.yaml`、`.pnpm-workspace-state-v1.json`。
    - `node -v`（Git Bash）：`v22.22.2`。`spawnSync("pnpm -v", { shell: true })` 在 repo 內：`10.17.0`；`spawnSync("pnpm.cmd", ["-v"])`：`EINVAL`；`spawnSync("exit 3", { shell: true })`：結束碼 `3`。
    - scratchpad 內以 `npm run` 執行 `node --test \"scripts/*.test.mjs\"`：glob 展開、`# pass 2`、`# fail 0`。匯入不存在的模組：`ERR_MODULE_NOT_FOUND`、`# fail 1`；匯入不存在的具名匯出：`SyntaxError: … does not provide an export named …`、`# fail 1`。
    - `.github/`、`.husky/` 不存在；`git config core.hooksPath` 無值。
    - `DO_NOT_TRACK=1 openspec validate preflight-script --strict`：valid。
  - **runbook 起點基線**（P0 合併前，`main@3ce367f0`，僅供參考）：前端 259 檔／1620 測試、1 failed；後端 29／244、3～6 failed；核心 13／36；tsc 三段 exit 0；lint 0 errors／3 warnings。**本 change 以 P0 合併後的回填值為準。**
  - **apply 1.1 實測**（2026-12-12，Linux 雲端容器，分支 `change/preflight-script`，起點 `main@ae248eb4`）：
    - P0 前置條件全部成立：`archive/2026-12-10-windows-test-compat` 存在、`changes/windows-test-compat` 不存在；`.gitattributes` 存在；`hono-pickball/vitest.config.ts:42` 為 `testTimeout: 30_000`（恰一筆）；`git log --merges main` 含 `d0f1d88e merge: windows-test-compat`。
    - `git status --porcelain` 為空；`git config core.autocrlf` 在本容器為**未設定**（非 `false`，Linux 容器常態，`.gitattributes` 已強制 LF；不得改 git 設定）。
    - `node -v` = `v22.23.5`；`pnpm -v` = `10.17.0`；`pnpm exec node -v` = `v22.23.5`（本容器 Node 比 `.node-version` 的 22.22.2 新，pnpm 僅警告 engine）。
    - 基線沿用 P3 合併後（`main@a8c7019c`）本容器實測：前端 266 檔／1648 測試全綠、後端 29／244、核心 13／36；tsc 三段與核心、後端 typecheck exit 0；lint 0 errors／2 warnings。runbook 起點基線欄為 Windows 值，僅供參考。
- **完成後預期值**（供 §7 對照）：
  - `pnpm test:scripts`：3 檔、`# pass 19`、`# fail 0`。
  - `pnpm preflight`：第 1～5 步皆通過、結束碼 0；lint errors／warnings、前端／核心／後端的檔數與測試數與 P0 合併後基線相同。
  - `pnpm --filter ./hono-pickball typecheck`、`pnpm --filter ./packages/pickball-core typecheck` exit 0。
  - `playwright test --list` 不變（本 change 不動 E2E，不在實作期間量測）。
  - 封存後 `validate --specs --strict` 0 ERROR、WARNING 不多於封存前；`dev-workflow` 的 Requirement 數加 5、無重複。
- **Initial commit hash**：`ae248eb49c733bbfebb283c03696e2715eff88c6`（`main`，分支 `change/preflight-script` 由此建立）
- **Worktree path** (absolute): `/home/user/repo`（主 repo，非 linked worktree；artifact 內的 Windows 路徑一律讀成此路徑）

## Teardown

合併回 `main`、經 coordinator 獨立驗證並 archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git switch main
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git branch -d change/preflight-script
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && netstat -ano | findstr ":3005 :8787"   # 7.4 後應無本 repo 的 listener；有則依 PID 清除
```

`nextjs-pickball/.next`、`.open-next` 由 7.4 的 E2E 與 preview 產生，皆已被 `.gitignore` 忽略；下一棒 build／preview 前依 `nextjs-pickball/CLAUDE.md` 的規則清除。

## 注意事項

- **無新相依、無 migration、不改產品程式碼、不改任何 workspace 的檔案**。改動限 proposal Impact：
  - 新增 6 檔：`scripts/preflight.mjs`、`scripts/preflight-process.mjs`、`scripts/preflight-lib.mjs`、`scripts/preflight-steps.test.mjs`、`scripts/preflight-run.test.mjs`、`scripts/preflight-preview.test.mjs`。
  - 修改 3 檔：root `package.json`（`scripts` 兩行）、`README.md`（一行）、`CLAUDE.md`（兩列）。
- **換行與編碼**：repo 已設定 `core.autocrlf=false`、`core.eol=lf`（P0 合併後另有 `.gitattributes`），檔案一律 LF、UTF-8 無 BOM，**不得改回，也不得改任何 git 設定**。以 PowerShell 寫檔時注意不要產生 CRLF 或 BOM。
- **指令位置**：所有 pnpm 指令都在 repo 內執行（`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && …`）。工具腳本測試為 `node --test scripts/<檔名>` 或 `pnpm test:scripts`。
- **型別與 lint**：`scripts/` 不在任何 tsconfig 或 ESLint 範圍內（design D10）。本 change 的 RED 不產生型別錯誤，主 repo 的 Stop hook 不受影響。編輯 `scripts/` 時 ESLint hook 不觸發或輸出 "File ignored"，屬正常。
- **重負載**（全套單元測試、全套 lint、tsc、build、preview、E2E、dev server、`pnpm preflight`）一次只跑一個、前景執行，不得背景並行。後端全套對負載特別敏感：7.1 前先向 coordinator 確認沒有其他重負載在跑。前端 dev server 在 **:3005**、後端在 **:8787**。
- **實作期間不執行 E2E、不執行 preview**（使用者指示）：`pnpm preflight --full` 只由 coordinator 在 7.4 執行一次，它本身就會跑完整 E2E 與 preview，兼作合併前 gate。
- **清殘留 process**：`netstat -ano | findstr ":3005 :8787"` 找 PID，以 PowerShell `Get-Process -Id <pid> | Select-Object Path` 確認路徑含 `hono-nextjs-pickball` 才 kill；禁止依名稱整批 kill。preview 的埠以 7.4 輸出的 `Ready on` 為準。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。後端測試在受限沙箱噴 `listen EPERM 127.0.0.1` 屬環境限制，放行後重跑。
- **openspec**：apply 期間任何角色**不得執行 `openspec archive`**；封存由 coordinator 在合併後執行（tasks 7.6）。
