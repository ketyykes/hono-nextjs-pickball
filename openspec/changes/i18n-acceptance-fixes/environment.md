<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: i18n-acceptance-fixes

> **本專案不使用 git worktree**（沿用 2026-09-03 使用者指示，runbook「執行模式」）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行）。

## Branch

- **Branch name**: `change/i18n-acceptance-fixes`
- **Base branch**: `main`

> 分支由 coordinator 從 `main@e0c33983`（「docs: runbook 記錄 L9 完成」）建立並切換；leader 啟動時不要重建。propose 的 artifact commit 在本分支上。
> design「修正項目與定稿」的「現有原文」與既有測試盤點皆以 `e0c33983` 為準（apply §1.2 以分支起點重新核對）。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks §1.1）：

```bash
lsof -i :3005 -i :8787                                                     # 殘留 dev server：只 kill 路徑含 Desktop/project/nextjs-pickball 的 PID
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain   # 必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/i18n-acceptance-fixes
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
/tmp/lock-fast.sh nextjspickball "i18n-acceptance-fixes baseline"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**（apply tasks 1.1，2026-12-06 於分支 HEAD `4bd8779c`（產品檔＝`main@e0c33983`）實測）：PASS
  - `pnpm install`：Done，`git status --porcelain` 為空（lockfile 零變動）
  - 雙鎖 `pnpm test`：前端 253 檔／1530 測試、核心 13／36 全綠；後端首跑 1 failed（`test/version-floor.test.ts`「其他使用者有較高版本的同 id 資料時逐筆刪除路徑只依本人的資料提高下限」`Test timed out in 5000ms`，當時 load 升到 20）→ 單檔重跑 13／13 綠 → 雙鎖重跑後端全套 29 檔／240 測試全綠。判定為高負載下的逾時，與本 change 無關
  - `pnpm -r exec tsc --noEmit`：exit 0
  - 雙鎖 `pnpm --dir …/nextjs-pickball lint`：0 errors／3 warnings（exit 0）
  - `playwright test --list`：1019 tests in 50 files；chromium、firefox、webkit、mobile-chrome、mobile-safari 各 175，i18n 82，user-data 50，recording 12
- **Initial commit hash**：`e0c33983830d49a0bc817a7ef0c8e9a12faebdb1`（`main` HEAD＝分支起點）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/i18n-acceptance-fixes
```

## 注意事項

- 本 change 只動前端靜態英文文案（`messages/en.json`、`data/quiz/questions.en.ts`）與新增 1 支測試，**無新相依、無 migration、不新增路由檔、不新增 E2E**；後端與核心套件不改。
- 單檔測試（免鎖；**`--run` 前不可加 `--`**；不要用 `pnpm --dir <root> --filter ./<ws>`）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款），以 exit code 為準，編輯器診斷不可信。
- 重負載（全套 eslint、全套 vitest、build）一律雙鎖：`/tmp/lock-fast.sh nextjspickball "<說明>"` → `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。
- **實作期間不執行 E2E**（使用者指示）：只做 `playwright test --list`；執行由 coordinator 在合併前一次跑。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
