<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: e2e-timing-stability

> **本專案不使用 git worktree**（沿用 2026-09-03 使用者指示，`followup-runbook-f1-f4.md`「沿用的使用者硬規則」第 5 條）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行）。

## Branch

- **Branch name**: `change/e2e-timing-stability`
- **Base branch**: `main`

> 分支由 coordinator 從 `main@af56c897`（「docs: 新增雙語系後續修補 runbook 並移出後續候選」）建立並切換；leader 啟動時不要重建。propose 的 artifact commit 在本分支上。
> design「Context」的行號與現況、「同模式盤點」皆以 `af56c897` 為準（apply §1.2 以分支起點重新核對）。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks §1.1）：

```bash
lsof -i :3005 -i :8787                                                     # 殘留 dev server：只 kill 路徑含 Desktop/project/nextjs-pickball 的 PID
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain   # 必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/e2e-timing-stability
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
/tmp/lock-fast.sh nextjspickball "e2e-timing-stability baseline"
uptime                                                                      # load < 20 才繼續
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**（apply 1.1 實測，2026-12-06，分支 HEAD `df6eef5b`，load 約 2.3）：前端 254 檔／1535 測試、後端 29／240、核心 13／36 全綠（`pnpm test` exit 0）；`pnpm -r exec tsc --noEmit` exit 0；lint 0 errors／3 warnings；`playwright test --list` 1019 tests in 50 files（chromium、firefox、webkit、mobile-chrome、mobile-safari 各 175，i18n 82，user-data 50，recording 12）；`pnpm install` 後 `git status --porcelain` 為空。與下列預期值一致。
- **Baseline 預期值**（propose 時記錄；runbook 起點基線，`main@77162282` 起產品與測試檔未變）：前端 254 檔／1535 測試、後端 29／240、核心 13／36 全綠；`pnpm -r exec tsc --noEmit` exit 0；lint 0 errors／3 warnings；`playwright test --list` 1019 tests in 50 files（propose 時已實測：chromium、firefox、webkit、mobile-chrome、mobile-safari 各 175，i18n 82，user-data 50，recording 12）
- **Initial commit hash**：`af56c897a7ed2df28651921061f06dcc945f1e55`（`main` HEAD＝分支起點）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/e2e-timing-stability
```

## 注意事項

- 本 change 只改三個既有測試檔各一行（另加一行 JSDoc 說明；design「既有測試檔變動清單」），**無新相依、無 migration、不改產品程式碼、不新增或刪除 test**。
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款），以 exit code 為準，編輯器診斷不可信。
- 重負載（全套 eslint、全套 vitest）一律雙鎖：`/tmp/lock-fast.sh nextjspickball "<說明>"` → `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。
- **實作期間不執行 E2E**（使用者指示）：只做 `playwright test --list`；執行由 coordinator 在合併前一次跑。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
