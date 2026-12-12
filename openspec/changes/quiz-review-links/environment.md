<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: quiz-review-links

> **本專案不使用 git worktree 實作**（`docs/followup-runbook-f1-f4.md`「沿用的使用者硬規則」第 5 條；`session-ops-runbook-p1-p7.md` 裁決 D6 沿用）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`（唯一例外：coordinator 在 9.1 為對照 `main` 建立 repo 外的暫存複本，只供對照、不在其中實作，用完 `git worktree remove`）、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行）。

## Branch

- **Branch name**: `change/quiz-review-links`
- **Base branch**: `main`

> 依 runbook「每個 change 的流程」，本 change 的 artifact 先 commit 進 `main`，再由 coordinator 從該 commit 建立並切換分支；leader 啟動時不要重建。依 runbook 的執行順序，本 change 在 P0 `windows-test-compat` 與 P2 `scoreboard-wake-lock` 合併封存之後才 apply，屆時 `main` 會比 propose 時多出那兩個 change 的 commit。propose 撰寫時 `main` HEAD 為 `83dc8e671cfa06597d4c63df5a76903dd4a773c2`（「docs(openspec): propose windows-test-compat（P0）」），design「Context」的行號皆以此為準（apply 1.2 以分支起點重新核對）。

## Setup commands

本機為 Windows（Git Bash 與 PowerShell）。以下每一行都在 repo 內執行（Git Bash；subagent 的 cwd 每次呼叫都會重設，所以每個呼叫都以 `cd` 開頭）。coordinator 執行第一段，其後由 leader 執行（tasks 1.1）：

```bash
# coordinator（artifact commit 進 main 之後執行一次）
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git switch -c change/quiz-review-links main

# leader
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && netstat -ano | findstr ":3005 :8787"   # 有 listener 時以 PowerShell Get-Process -Id <pid> 確認路徑含本 repo 才 kill
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git status --porcelain                 # 必須為空
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git branch --show-current              # 必須為 change/quiz-review-links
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
  - propose 時實測（2026-12-10，HEAD `83dc8e67`）：
    - `DO_NOT_TRACK=1 openspec validate quiz-review-links --strict`：valid
    - scratchpad 複本內 `openspec archive quiz-review-links -y`：`+ 5, ~ 1, - 0, → 0`；封存前後 `validate --specs --strict` 皆 **0 ERROR／150 WARNING**；`quiz` Requirement 17、Scenario 60、無重複（design Context 第 18 列）
  - 引用的基線（未於 propose 重跑）：runbook 起點 `main@3ce367f0` 的 `--list` **1144 tests in 53 files**、前端 259 檔／1620 測試（1 個 Windows 特有失敗，由 P0 處理）
  - apply 1.1 實測（2026-12-12，Linux 雲端容器，分支起點 `main@f124c371082210c2556f3456ad7f553302264e5e`，`pnpm install --frozen-lockfile` 後 porcelain 仍為空）：
    - 前端 **261 檔／1631 測試**全過；後端 **29／244** 全過；核心 **13／36** 全過
    - `pnpm -r exec tsc --noEmit`、核心 `typecheck`、後端 `typecheck` 皆 exit 0；`pnpm lint` 0 errors／3 warnings；`playwright test --list` **Total: 1159 tests in 54 files**
    - `git config core.autocrlf` 在這台為「未設定」（與 tasks 1.1 寫的 `false` 不同）：root `.gitattributes`（`* text=auto eol=lf`）已強制 LF，工作樹檔案皆為 LF，不需也不得改 git 設定
    - 完成後預期值換算：前端 **266 檔／1648 測試**；後端 29／244、核心 13／36 不變；`--list` **1170 tests in 56 files**；lint 0／3；`validate --specs --strict` 封存後 ERROR 0、WARNING ≤ 150
- **完成後預期值**（供 §8 對照，皆相對 1.1 實測）：前端 **檔數＋5、測試數＋17**；後端、核心與 1.1 相同；`--list` **總數＋11、檔數＋2**（以 1144／53 為底即 1155／55；P0、P2 合併後的實際底數由 1.1 回填）；lint errors／warnings 與 1.1 相同；`validate --specs --strict` 封存後 ERROR 0、WARNING 不多於封存前
- **Initial commit hash**：`f124c371082210c2556f3456ad7f553302264e5e`（2026-12-12 回填；原註記：預期為本 change artifact commit 進 `main` 後、且 P0／P2 已合併封存的 HEAD）
- **Worktree path** (absolute): `C:/Users/user/Desktop/project/hono-nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git switch main
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && rm -rf nextjs-pickball/.next
cd C:/Users/user/Desktop/project/hono-nextjs-pickball && git branch -d change/quiz-review-links
```

## 注意事項

- **無新相依、無 migration、不改 `i18n/**`、不改指南頁**；改動限 proposal Impact 所列檔案（皆在 `nextjs-pickball/` 下。新增 8：`components/quiz/WrongAnswerReview.tsx`、5 個單元測試檔、2 個 E2E spec；修改 10：`data/quiz/questions.ts`、`data/quiz/questions.en.ts`、`hooks/useQuiz.ts`、`components/quiz/ResultScreen.tsx`、`components/quiz/QuizShell.tsx`、`components/quiz/QuestionCard.tsx`、`messages/zh-TW.json`、`messages/en.json`、`hooks/useQuiz.bank.test.ts`、`nextjs-pickball/CLAUDE.md`）。
- **換行與編碼**：repo 已設定 `core.autocrlf=false`，檔案一律 LF、UTF-8，**不得改回**；以 PowerShell 寫檔時注意不要產生 CRLF 或 BOM（翻譯 JSON 尤其要保持 UTF-8 無 BOM）。
- **指令位置**：所有 pnpm 指令在 repo 內執行（`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && …`）；在 repo 外的 cwd 會被 corepack 換成 pnpm 12.9.1 而以 `ERR_PNPM_BAD_PM_VERSION` 失敗。單檔測試 `pnpm --filter ./nextjs-pickball test --run <path>`（**`--run` 前不可加 `--`**）；這台機器單檔約 1 分鐘。
- 型別：`pnpm -r exec tsc --noEmit`（Stop hook 同款）不含 `packages/pickball-core/test/**` 與 `hono-pickball/test/**`，另跑兩者的 `typecheck`。以 exit code 為準，編輯器診斷不可信。
- **Stop hook 會擋主 worktree 的 tsc 紅燈**：本 change 在主 repo 進行；**2.1、3.1、4.1、4.3 的 RED commit 都有型別錯誤**（測試引用尚不存在的欄位、函式、模組、prop 或翻譯 key），各自的 GREEN（2.2、3.2、4.2、4.4）**必須在同一次 Implementer 派工內緊接完成**，leader 不得在 RED 與 GREEN 之間結束回合。5.1 的 RED 不引入型別錯誤。
- **重負載**（全套單元測試、全套 lint、build、preview、E2E、dev server）一次只跑一個、前景執行；不得背景並行。單檔或單目錄 vitest 不算重負載，但同樣一次一個。前端 dev server 在 **:3005**、後端在 **:8787**。
- **實作期間不執行 E2E**（使用者指示）：只做 `playwright test --list`；E2E 由 coordinator 在合併前一次跑（tasks 9.1）。
- 清殘留 process：`netstat -ano | findstr ":3005 :8787"` 找 PID，以 PowerShell `Get-Process -Id <pid> | Select-Object Path` 確認路徑含 `hono-nextjs-pickball` 才 kill；禁止依名稱整批 kill。service binding 失敗時先找重複的 dev server（root `CLAUDE.md`「執行環境注意」）。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
- build／preview 前先停 dev server 並 `rm -rf nextjs-pickball/.next`；dev server 若改動 `nextjs-pickball/next-env.d.ts`，結束後以 `git checkout -- nextjs-pickball/next-env.d.ts` 還原。
- apply 期間任何角色**不得執行 `openspec archive`**、不得改 `openspec/specs/**`、`docs/**`、`session-ops-runbook-p1-p7.md`；術語表追加與封存由 coordinator 在合併後執行（tasks 9.4、9.5）。
- commit 不加任何 footer（不加 Claude-Session、Generated、Co-Authored-By）；不 push。
