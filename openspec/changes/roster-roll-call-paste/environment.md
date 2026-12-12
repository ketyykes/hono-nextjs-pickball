<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: roster-roll-call-paste

> **本專案不使用 git worktree 實作**（`docs/followup-runbook-f1-f4.md`「沿用的使用者硬規則」第 5 條；`session-ops-runbook-p1-p7.md` 裁決 D6 沿用）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`（唯一例外：coordinator 在 8.1 為對照 `main` 建立 repo 外的暫存複本，只供對照、不在其中實作，用完 `git worktree remove`）、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行）。

## Branch

- **Branch name**: `change/roster-roll-call-paste`
- **Base branch**: `main`

> 依 runbook「每個 change 的流程」，本 change 的 artifact 先 commit 進 `main`，再由 coordinator 從該 commit 建立並切換分支；leader 啟動時不要重建。
> **前置條件**：P0 `windows-test-compat` 與 P5 `session-rest-baseline` 已合併並封存（本 change 匯入 P5 新增的 `@pickball/core/matchmaker/rest-baseline`，並依賴 P5 修改後的 `addPlayer`）。依 runbook 的執行順序，P2～P4 也會在本 change 之前合併。propose 撰寫時 `main` HEAD 為 `8b244fc95753e752a86bb7317e9a02beddf894bb`（「docs: runbook 記錄 P5 propose、模擬結果與定案規則」），design「Context」的行號皆以此為準（apply 1.2 以分支起點重新核對）。

## Setup commands

本機為 Windows（Git Bash 與 PowerShell）。以下每一行都在 repo 內執行（Git Bash；subagent 的 cwd 每次呼叫都會重設，所以每個呼叫都以 `cd` 開頭）。coordinator 執行第一段，其後由 leader 執行（tasks 1.1）：

```bash
# coordinator（artifact commit 進 main 之後執行一次）
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git switch -c change/roster-roll-call-paste main

# leader
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && netstat -ano | findstr ":3005 :8787"   # 有 listener 時以 PowerShell Get-Process -Id <pid> 確認路徑含本 repo 才 kill
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git status --porcelain                 # 必須為空
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git branch --show-current              # 必須為 change/roster-roll-call-paste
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

- **Baseline tests**（propose 時未跑任何單元測試或 E2E——本機有其他專案佔滿 CPU，依 coordinator 指示不跑重負載；apply 1.1 實測後回填三組檔數／測試數、tsc、lint、`--list`）：
  - propose 時實測（2026-12-10，HEAD `8b244fc9`）：
    - `DO_NOT_TRACK=1 openspec validate roster-roll-call-paste --strict`：valid
    - delta 六條 ADDED 本文長度 348／272／458／319／312／109（皆 ≤ 500）；38 個 Scenario 標題與主 spec 全部 capability、P5 `session-rest-baseline` 的 delta 皆不重名
  - 引用的基線（未於 propose 重跑）：runbook 起點 `main@3ce367f0` 的 `--list` **1144 tests in 53 files**、前端 259 檔／1620 測試；P0、P2～P5 合併後會增加，以 1.1 實測為準
  - apply 1.1 實測：見本檔末「1.1／1.2 實測紀錄」（基線沿用 P5 實測，起點 `6d65e54580cea3c3d63522b80a28682bb4540e29`）
- **完成後預期值**（供 §7 對照，皆相對 1.1 實測）：前端 **檔數＋6、測試數＋39**；後端、核心與 1.1 相同；`--list` **總數＋7、檔數＋3**（以 1144／53 為底即 1151／56；實際底數由 1.1 回填）；lint errors／warnings 與 1.1 相同；`validate --specs --strict` 封存後 ERROR 0、WARNING 不多於封存前
- **Initial commit hash**：`6d65e54580cea3c3d63522b80a28682bb4540e29`（P5 封存後的 main）
- **Worktree path** (absolute): `C:/Users/user/Desktop/project/hono-nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git switch main
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && rm -rf nextjs-pickball/.next
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git branch -d change/roster-roll-call-paste
```

## 注意事項

- **無新相依、無 migration、不改後端與核心套件、不改 `i18n/**`、不改名單 store 與 `roster.ts`**；改動限 proposal Impact 所列檔案（皆在 `nextjs-pickball/` 下。新增 10：`lib/matchmaker/roll-call.ts`、`components/matchmaker/RollCallDialog.tsx`、5 個單元測試檔、3 個 E2E spec；修改 3：`app/[locale]/matchmaker/players/page.tsx`、`messages/zh-TW.json`、`messages/en.json`）。
- **換行與編碼**：repo 已設定 `core.autocrlf=false`，檔案一律 LF、UTF-8，**不得改回**；以 PowerShell 寫檔時注意不要產生 CRLF 或 BOM（翻譯 JSON 尤其要保持 UTF-8 無 BOM）。測試樣本 S8 的 `\r\n` 一律以跳脫序列寫在字串裡，不得讓測試檔本身含 CR。
- **指令位置**：所有 pnpm 指令在 repo 內執行（`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && …`）；在 repo 外的 cwd 會被 corepack 換成 pnpm 12.9.1 而以 `ERR_PNPM_BAD_PM_VERSION` 失敗。單檔測試 `pnpm --filter ./nextjs-pickball test --run <path>`（**`--run` 前不可加 `--`**；路徑含 `[locale]` 時加引號）；這台機器單檔約 1 分鐘。
- 型別：`pnpm -r exec tsc --noEmit`（Stop hook 同款）不含 `packages/pickball-core/test/**` 與 `hono-pickball/test/**`，另跑兩者的 `typecheck`。以 exit code 為準，編輯器診斷不可信。
- **Stop hook 會擋主 worktree 的 tsc 紅燈**：本 change 在主 repo 進行；**2.1、3.1、4.1 的 RED commit 都有型別錯誤**（測試引用尚不存在的模組、匯出或翻譯 key），各自的 GREEN（2.2、3.2、4.2）**必須在同一次 Implementer 派工內緊接完成**，leader 不得在 RED 與 GREEN 之間結束回合。5.1 的 RED 不引入型別錯誤。
- **重負載**（全套單元測試、全套 lint、build、preview、E2E、dev server）一次只跑一個、前景執行；不得背景並行。單檔或單目錄 vitest 不算重負載，但同樣一次一個。前端 dev server 在 **:3005**、後端在 **:8787**。
- **實作期間不執行 E2E**（使用者指示）：只做 `playwright test --list`；E2E 由 coordinator 在合併前一次跑（tasks 8.1）。
- 清殘留 process：`netstat -ano | findstr ":3005 :8787"` 找 PID，以 PowerShell `Get-Process -Id <pid> | Select-Object Path` 確認路徑含 `hono-nextjs-pickball` 才 kill；禁止依名稱整批 kill。service binding 失敗時先找重複的 dev server（root `CLAUDE.md`「執行環境注意」）。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
- build／preview 前先停 dev server 並 `rm -rf nextjs-pickball/.next`；dev server 若改動 `nextjs-pickball/next-env.d.ts`，結束後以 `git checkout -- nextjs-pickball/next-env.d.ts` 還原。
- apply 期間任何角色**不得執行 `openspec archive`**、不得改 `openspec/specs/**`、`docs/**`、`session-ops-runbook-p1-p7.md`；術語表追加與封存由 coordinator 在合併後執行（tasks 8.4、8.5）。
- commit 不加任何 footer（不加 Claude-Session、Generated、Co-Authored-By）；不 push。

## 1.1／1.2 實測紀錄（apply 起點）

- 分支 `change/roster-roll-call-paste`，起點為 P5 封存後的 `main@6d65e545`；`git status --porcelain` 為空。容器 `git config core.autocrlf` 未設定（`.gitattributes` 強制 LF，不更動設定）。
- 基線沿用 P5 合併前最後一次完整實測（P5 之後 main 只有 openspec／docs 變動，無程式碼改動）：核心 15 檔／43、前端 275 檔／1667、後端 30 檔／250；lint 0 errors／2 warnings；`playwright test --list` 1187 tests／59 files。換算完成後預期值：前端 281 檔／1706、`--list` 1194／62。
- 1.2：P5 已封存（`archive/2026-12-12-session-rest-baseline`）、主 spec 含 P5 新 Requirement；`restCountOnJoin(players, selfId, ownRestCount)` 與 `addPlayer`／`updatePlayer` 介面與 design 一致；`8b244fc9..main` 未動 design 所列的七個檔案；`players.rollCall` 兩個翻譯檔都不存在、`components/ui/` 無 checkbox；`MAX_PLAYERS_PER_IMPORT` 為 500；`validate --strict` valid；delta 標題與主 spec 無重名；design Q1、Q2 已有 coordinator 裁定。
