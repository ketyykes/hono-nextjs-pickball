<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: scoreboard-wake-lock

> **本專案不使用 git worktree 實作**（`followup-runbook-f1-f4.md`「沿用的使用者硬規則」第 5 條；`session-ops-runbook-p1-p7.md` 裁決 D6 沿用）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`（唯一例外：coordinator 在 6.6 為對照 `main` 建立 repo 外的暫存複本，只供對照、不在其中實作，用完 `git worktree remove`）、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行）。

## Branch

- **Branch name**: `change/scoreboard-wake-lock`
- **Base branch**: `main`

> 依 runbook「每個 change 的流程」，本 change 的 artifact 先 commit 進 `main`，再由 coordinator 從該 commit 建立並切換分支；leader 啟動時不要重建。propose 撰寫時 `main` HEAD 為 `3ce367f0ccdcded9bc8ded04a5e7989b6e708c24`（「docs(openspec): 補齊 11 份主 spec 的 Purpose」），design「Context」的行號皆以此為準（apply 1.2 以分支起點重新核對）。

## Setup commands

本機為 Windows（Git Bash 與 PowerShell）。以下每一行都在 repo 內執行（Git Bash；subagent 的 cwd 每次呼叫都會重設，所以每個呼叫都以 `cd` 開頭）。coordinator 執行第一段，其後由 leader 執行（tasks 1.1）：

```bash
# coordinator（artifact commit 進 main 之後執行一次）
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git switch -c change/scoreboard-wake-lock main

# leader
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && netstat -ano | findstr ":3005 :8787"   # 有 listener 時以 PowerShell Get-Process -Id <pid> 確認路徑含本 repo 才 kill
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git status --porcelain                 # 必須為空
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git branch --show-current              # 必須為 change/scoreboard-wake-lock
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git config core.autocrlf                # 必須為 false
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm install
# 以下重負載一次一個、前景執行
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm test
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm -r exec tsc --noEmit
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./packages/pickball-core typecheck
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./hono-pickball typecheck
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm lint
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball exec playwright test --list
```

## Verification

- **Baseline tests**（propose 時未重跑全套單元測試；apply 1.1 實測後回填三組檔數／測試數、tsc、lint）：
  - propose 時實測（2026-12-10，HEAD `3ce367f0`）：
    - `pnpm --filter ./nextjs-pickball exec playwright test --list`：**`Total: 1144 tests in 53 files`**
    - `pnpm --filter ./nextjs-pickball test --run components/scoreboard/Scoreboard hooks/useRecordingSession hooks/hooksInventory`：**8 檔 21 測試全綠**
    - `DO_NOT_TRACK=1 openspec validate --specs --strict`：**0 ERROR／150 WARNING**；`DO_NOT_TRACK=1 openspec validate scoreboard-wake-lock --strict`：valid
    - scratchpad 複本內 `openspec archive scoreboard-wake-lock -y`：`+ 4, ~ 0, - 0, → 0`，封存後仍 0 ERROR／150 WARNING（design Context 第 12 列）
    - 在 `C:/` 執行 `pnpm --dir <workspace> test …` 以 `ERR_PNPM_BAD_PM_VERSION`（corepack 12.9.1）失敗；在 repo 內執行為 pnpm 10.17.0（design Context 第 11 列）
  - apply 1.1 實測（2026-12-10，HEAD `b7be13561e3b0325f1343ee2a475c6158923d2ed`，分支 `change/scoreboard-wake-lock`）：
    - `git status --porcelain` 為空，`pnpm install`（pnpm 10.17.0）後仍為空；`core.autocrlf=false`；:3005／:8787 無 listener
    - 單元測試（因單一前景呼叫的時限，`pnpm test` 拆成三個 workspace 依序各跑一次，範圍與 `pnpm -r test` 相同）：前端 **259 檔／1620 測試**全過（`pnpm test:web`，221 秒）；後端 **29 檔／244 測試**全過（`pnpm test:api`，未出現 bad port）；核心 **13 檔／36 測試**全過
    - `pnpm -r exec tsc --noEmit`、`pnpm --filter ./packages/pickball-core typecheck`、`pnpm --filter ./hono-pickball typecheck`：皆 exit 0
    - `pnpm lint`：**0 errors／3 warnings**（既有三個 `no-unused-vars`）
    - `pnpm --filter ./nextjs-pickball exec playwright test --list`：**`Total: 1144 tests in 53 files`**（chromium、firefox、webkit、mobile-chrome、mobile-safari 各 198；i18n 89；user-data 53；recording 12）
    - 以上與 coordinator 提供的 P0 合併後基準（`main@13189b6e`）完全相同
- **完成後預期值**（供 §6 對照）：前端 **1.1 檔數＋2、測試數＋11**；後端、核心與 1.1 相同；`--list` **1159 tests in 54 files**；lint errors／warnings 與 1.1 相同；`validate --specs --strict` 封存後 0 ERROR／150 WARNING
- **Initial commit hash**：`b7be13561e3b0325f1343ee2a475c6158923d2ed`（分支起點 `main@b7be1356`「docs: runbook 記錄 P0 完成、Windows 上的 E2E 基準與 gate 跑法」；本 change artifact 於 `0ba72c75` 進 `main`，其後 P0 合併）
- **Worktree path** (absolute): `C:/Users/user/Desktop/project/hono-nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git switch main
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && rm -rf nextjs-pickball/.next
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git branch -d change/scoreboard-wake-lock
```

## 注意事項

- **無新相依、無 migration、不改翻譯檔、不改 `hooks/**`**；改動限 proposal Impact 所列 6 檔（新增 4：`lib/scoreboard/screen-wake-lock.ts`、`lib/scoreboard/screen-wake-lock.test.ts`、`components/scoreboard/Scoreboard.wake-lock.test.tsx`、`tests/e2e/specs/scoreboard-wake-lock.spec.ts`；修改 2：`components/scoreboard/Scoreboard.tsx`、`nextjs-pickball/CLAUDE.md`）。
- **換行與編碼**：repo 已設定 `core.autocrlf=false`，檔案一律 LF、UTF-8，**不得改回**；以 PowerShell 寫檔時注意不要產生 CRLF 或 BOM。
- **指令位置**：所有 pnpm 指令在 repo 內執行（`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && …`）；單檔測試 `pnpm --filter ./nextjs-pickball test --run <path>`（**`--run` 前不可加 `--`**）。
- 型別：`pnpm -r exec tsc --noEmit`（Stop hook 同款）不含 `packages/pickball-core/test/**` 與 `hono-pickball/test/**`，另跑兩者的 `typecheck`。以 exit code 為準，編輯器診斷不可信。
- **Stop hook 會擋主 worktree 的 tsc 紅燈**：本 change 在主 repo 進行；2.1 的 RED（匯入尚不存在的模組）有 TS2307，**2.1 與 2.2 必須在同一次 Implementer 派工內連續完成**，leader 不得在兩者之間結束回合。3.1 的 RED 不引入型別錯誤。
- **重負載**（全套單元測試、全套 lint、build、preview、E2E、dev server）一次只跑一個、前景執行；不得背景並行。前端 dev server 在 **:3005**、後端在 **:8787**。
- **實作期間不執行 E2E**（使用者指示）：只做 `playwright test --list`；E2E 由 coordinator 在合併前一次跑（tasks 6.6）。
- 清殘留 process：`netstat -ano | findstr ":3005 :8787"` 找 PID，以 PowerShell `Get-Process -Id <pid> | Select-Object Path` 確認路徑含 `hono-nextjs-pickball` 才 kill；禁止依名稱整批 kill。service binding 失敗時先找重複的 dev server（root `CLAUDE.md`「執行環境注意」）。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。後端測試在受限沙箱噴 `listen EPERM 127.0.0.1` 屬環境限制，放行後重跑。
- build／preview 前先停 dev server 並 `rm -rf nextjs-pickball/.next`；dev server 若改動 `nextjs-pickball/next-env.d.ts`，結束後以 `git checkout -- nextjs-pickball/next-env.d.ts` 還原。
- apply 期間任何角色**不得執行 `openspec archive`**；封存由 coordinator 在合併後執行（tasks 6.9）。
- 真機驗收（iPhone Safari、Android Chrome）由使用者執行（tasks 6.10），不阻擋合併。
