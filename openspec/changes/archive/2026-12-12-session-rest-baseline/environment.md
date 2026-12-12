<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: session-rest-baseline

> **本專案不使用 git worktree 實作**（`followup-runbook-f1-f4.md`「沿用的使用者硬規則」第 5 條；`session-ops-runbook-p1-p7.md` 裁決 D6 沿用）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
>
> 禁止事項：
> - SHALL NOT `git worktree add`。唯一例外：coordinator 在 10.6 為對照 `main` 建立 repo 外的暫存複本，只供對照、不在其中實作，用完即 `git worktree remove`。
> - SHALL NOT 自行切換分支、`git merge`、`git push`。合併由 coordinator 於驗收後執行。
>
> **前置條件**：P0 `windows-test-compat` 已合併進 `main`（runbook 規定本批在 Windows 上依序 apply）。未合併時不得開始 apply。

## Branch

- **Branch name**: `change/session-rest-baseline`
- **Base branch**: `main`

> 依 runbook「每個 change 的流程」，本 change 的 artifact 先 commit 進 `main`，再由 coordinator 從該 commit 建立並切換分支；leader 啟動時不要重建。
>
> propose 撰寫時 `main` HEAD 為 `f517fda48d351dd3c44cb3bfa9d5d1ce2dca0a72`（「docs: runbook 記錄 P3 propose 與目前狀態」）。design「Context」的行號皆以此為準；apply 1.2 以分支起點重新核對。

## Setup commands

本機為 Windows（Git Bash 與 PowerShell）。以下每一行都在 repo 內執行：subagent 的 cwd 每次呼叫都會重設，所以每個呼叫都以 `cd` 開頭。

coordinator 執行第一段，其後由 leader 執行（tasks 1.1）：

```bash
# coordinator（artifact commit 進 main、且 P0 已合併之後執行一次）
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git switch -c change/session-rest-baseline main

# leader
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && netstat -ano | findstr ":3005 :8787"   # 有 listener 時以 PowerShell Get-Process -Id <pid> 確認路徑含本 repo 才 kill
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git status --porcelain                 # 必須為空
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git branch --show-current              # 必須為 change/session-rest-baseline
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

不需要任何 D1 migration（`--local` 或遠端皆無）。後端單元測試由 `@cloudflare/vitest-pool-workers` 在 miniflare 內自動套用既有 migration。

## Verification

**Baseline tests**：propose 時未重跑全套單元測試，apply 1.1 實測後回填三組檔數／測試數、tsc 與 lint。

propose 時實測（2026-12-10，HEAD `f517fda4`）：

- `DO_NOT_TRACK=1 openspec validate --specs --strict`：**0 ERROR／150 WARNING**。
- `DO_NOT_TRACK=1 openspec validate session-rest-baseline --strict`：valid。
- 10 條 delta 本文長度：346／228／395／406／479／360／364／403／199／292，皆 ≤ 500。
- scratchpad 複本內 `openspec archive session-rest-baseline -y`：`+ 9, ~ 1, - 0, → 0`；封存後仍為 0 ERROR／150 WARNING。四個主 spec 以 python 計數法皆「無重複」：player-roster 15 Requirement／112 Scenario、round-lifecycle 31／201、match-stage 37／134、user-data-sync 22／171。MODIFIED 區塊結尾的 `---` 分隔線保留恰一條。複本已刪除。
- E2E `--list` 基線引用 runbook 的 `main` 值 `1144 tests in 53 files`（本次 propose 未重跑 playwright）。P0、P2 等先合併的 change 可能已改變此值，**apply 1.1 必須重新實測**。
- `node openspec/changes/session-rest-baseline/simulation/simulate.mjs` 跑完約 18 秒，輸出即 proposal「Why」的表格。

apply 1.1 實測（2026-12-12，Linux 雲端容器，分支 `change/session-rest-baseline`，起點 `main@361cbbd4`）：
- P0 已在 `main`（`d0f1d88e merge: windows-test-compat`）；`git status --porcelain` 為空。
- 基線取自同日 P4 合併前後、本分支起點之前的實測（P3、P4 皆未改核心、後端與前端產品行為，P4 只動 `scripts/` 與文件）：前端 **266 檔／1648 測試**、後端 **29／244**、核心 **13／36**，全綠；tsc 三段與核心、後端 `typecheck` 皆 exit 0；`pnpm lint` **0 errors／2 warnings**；`playwright test --list` **1170 tests in 56 files**（P3 合併後實測，P4 未動 E2E）。
- 完成後預期值（相對上列）：核心 +2 檔／+7 it；後端 +1 檔／+4 it；前端 +9 檔／+19 it；`--list` +17；既有測試只動 `module-boundary.test.ts`、`expected-user-guard.test.ts`。

**完成後預期值**（供 §10 對照，皆相對 1.1 實測值）：

| 項目 | 檔數 | 測試數 |
|---|---|---|
| 前端單元測試 | +9 | +18 |
| 後端單元測試 | +1 | +4 |
| 核心單元測試 | +2 | +7 |
| E2E `--list` | +3 | +17 |

- 若 1.1 的 E2E 為 1144／53，則完成後為 1161／56。
- lint 的 errors／warnings 與 1.1 相同。
- `validate --specs --strict` 封存後為 0 ERROR，WARNING 不多於封存前。

**Initial commit hash**：`361cbbd4985882d47daa751737df93a6c0760968`（`main`，分支 `change/session-rest-baseline` 由此建立）

**Worktree path** (absolute): `/home/user/repo`（主 repo，非 linked worktree；artifact 內 Windows 路徑一律讀成此路徑）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git switch main
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && rm -rf nextjs-pickball/.next
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git branch -d change/session-rest-baseline
```

## 注意事項

**改動範圍**

- **無新相依、無 D1 migration、不改 `i18n/**`、不改 `wrangler.jsonc`**。
- 改動限 proposal Impact 所列檔案。
- 授權改動的既有測試只有 `packages/pickball-core/test/module-boundary.test.ts` 與 `hono-pickball/test/expected-user-guard.test.ts`。

**檔案格式與指令位置**

- **換行與編碼**：repo 已設定 `core.autocrlf=false`，檔案一律 LF、UTF-8，**不得改回**；以 PowerShell 寫檔時注意不要產生 CRLF 或 BOM。
- **指令位置**：所有 pnpm 指令在 repo 內執行（`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && …`）。
- **單檔測試**：`pnpm --filter ./<workspace> test --run <path>`，**`--run` 前不可加 `--`**。

**型別檢查**

- `pnpm -r exec tsc --noEmit`（Stop hook 同款）不含 `packages/pickball-core/test/**` 與 `hono-pickball/test/**`，要另跑兩者的 `typecheck`。以 exit code 為準，編輯器診斷不可信。
- **Stop hook 會擋主 worktree 的 tsc 紅燈**。本 change 在主 repo 進行，2.1、5.1、6.1、7.1 的 RED 有型別錯誤，各自 MUST 與其 GREEN 在同一次 Implementer 派工內連續完成，leader 不得在兩者之間結束回合。

**重負載與 E2E**

- **重負載**（全套單元測試、全套 lint、build、preview、E2E、dev server）一次只跑一個、前景執行，不得背景並行。
- 前端 dev server 在 **:3005**、後端在 **:8787**。
- **實作期間不執行 E2E**（使用者指示）：只做 `playwright test --list`；E2E 由 coordinator 在合併前一次跑（tasks 10.6）。

**process 與遠端資源**

- 清殘留 process：以 `netstat -ano | findstr ":3005 :8787"` 找 PID，以 PowerShell `Get-Process -Id <pid> | Select-Object Path` 確認路徑含 `hono-nextjs-pickball` 才 kill；禁止依名稱整批 kill。
- service binding 失敗時，先找重複的 dev server（root `CLAUDE.md`「執行環境注意」）。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
- 後端測試在受限沙箱噴 `listen EPERM 127.0.0.1` 屬環境限制，放行後重跑。

**build 與 archive**

- build／preview 前先停 dev server，並 `rm -rf nextjs-pickball/.next`。
- dev server 若改動 `nextjs-pickball/next-env.d.ts`，結束後以 `git checkout -- nextjs-pickball/next-env.d.ts` 還原。
- apply 期間任何角色**不得執行 `openspec archive`**；封存由 coordinator 在合併後執行（tasks 10.9）。

**部署**

- 部署順序**先 hono-pickball 後 nextjs-pickball**（design D9），由使用者在合併後自行執行，不在 apply 範圍內。
- `simulation/` 目錄的兩支腳本只是 propose 佐證，apply 不執行、不修改。
