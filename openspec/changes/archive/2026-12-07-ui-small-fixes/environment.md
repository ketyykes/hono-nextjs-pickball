<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: ui-small-fixes

> **本專案不使用 git worktree**（`followup-runbook-f1-f4.md`「沿用的使用者硬規則」第 5 條）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行）。

## Branch

- **Branch name**: `change/ui-small-fixes`
- **Base branch**: `main`

> 分支由 coordinator 從 `main@f1e7a45c`（「docs: runbook 記錄 F1 完成」）建立並切換；leader 啟動時不要重建。propose 的 artifact commit 在本分支上。
> design「Context」與 D6 表格的行號、量測座標皆以 `f1e7a45c` 為準（apply §1.2 以分支起點重新核對）。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks §1.1）：

```bash
lsof -i :3005 -i :8787                                                     # 殘留 dev server：只 kill 路徑含 Desktop/project/nextjs-pickball 的 PID
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain   # 必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/ui-small-fixes
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
/tmp/lock-fast.sh nextjspickball "ui-small-fixes baseline"
uptime                                                                      # load < 20 才繼續
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**（apply 1.1 實測，HEAD `b3fe1a76`，2026-12-06，雙鎖、load 2.6～9.7）：前端 254 檔／1535 測試、後端 29／240、核心 13／36 全綠（exit 0）；`pnpm -r exec tsc --noEmit` exit 0；lint 0 errors／3 warnings；`playwright test --list` 1019 tests in 50 files（chromium、firefox、webkit、mobile-chrome、mobile-safari 各 175，i18n 82，user-data 50，recording 12）；`pnpm install` 後 `git status --porcelain` 為空；`git log f1e7a45c..main` 無新 commit
- **Baseline 預期值**（propose 時記錄；F1 只改 E2E 檔，單元數字沿用 runbook 起點基線）：前端 254 檔／1535 測試、後端 29／240、核心 13／36 全綠；`pnpm -r exec tsc --noEmit` exit 0；lint 0 errors／3 warnings；`playwright test --list` 1019 tests in 50 files（propose 時已實測：chromium、firefox、webkit、mobile-chrome、mobile-safari 各 175，i18n 82，user-data 50，recording 12）
- **完成後預期值**（供 §5 對照）：前端 255 檔／1538 測試（新增 `dialog.test.tsx` 2 個 it、`metadata.test.ts` 1 個 it）；後端、核心不變；`--list` 1027 tests in 51 files（五瀏覽器各 176、i18n 85、user-data 50、recording 12）
- **Initial commit hash**：`f1e7a45c66968cfa084f227a06a1b383c2ee2568`（`main` HEAD＝分支起點；propose artifact commit 為 `b3fe1a7628499569b9ac7b007a2eed3d8f7beb21`）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/ui-small-fixes
```

## 注意事項

- **無新相依、無 migration、不動後端與核心套件**；產品改動限 proposal Impact 所列檔案。
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款），以 exit code 為準，編輯器診斷不可信。本 change 的 RED 以變數路徑動態匯入、不經型別解析，RED commit 的 tsc 仍為 exit 0（不代表 RED 寫錯）；RED 與 GREEN 仍須在同一回合內接續完成。
- 重負載（全套 eslint、全套 vitest、build、dev server）一律雙鎖：`/tmp/lock-fast.sh nextjspickball "<說明>"` → `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。dev server 不經 heavy.py（長駐），取鎖後背景啟動、用完 kill 再釋放鎖。
- **實作期間不執行 E2E**（使用者指示）：只做 `playwright test --list`；E2E 由 coordinator 在合併前一次跑。tasks 4.3 的版面量測是 `/tmp` 下的一次性 Playwright 腳本（不是 `playwright test`、不 commit）。
- 清 process 只 kill 路徑含本 repo 的 PID（必要時以 PPID 確認子行程），**禁止 `pkill -f`**。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
- build／preview 前先停 dev server 並 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`；dev server 若改動 `next-env.d.ts`，結束後以 `git -C <repo> checkout -- nextjs-pickball/next-env.d.ts` 還原。
