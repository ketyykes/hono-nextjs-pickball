<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: align-setup-slot-with-round

> **本專案不使用 git worktree**（使用者硬規則，見 `docs/followup-runbook-f1-f4.md`「沿用的使用者硬規則」第 5 條）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行）。

## Branch

- **Branch name**: `change/align-setup-slot-with-round`
- **Base branch**: `main`

> **前提**：`add-rally-scoring-mode` 與 `add-round-scoring-mode` 皆已合併封存後，才由 coordinator 從當時的 `main` 建立本分支並切換；leader 啟動時不要重建。propose 時 `main` HEAD 為 `2d891585d89f75702e4652d38b35142d77118367`（尚未包含前兩個 change），design「Context」表的檔案位置以此為準，apply 1.2 以分支起點重新核對。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks 1.1）：

```bash
lsof -i :3005 -i :8787                                                      # 殘留 dev server：只 kill 路徑含 Desktop/project/nextjs-pickball 的 PID
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain    # 必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/align-setup-slot-with-round
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
ls /tmp/lock-fast.sh /tmp/heavy-lock.sh                                     # 兩者都要存在，見「注意事項」
/tmp/lock-fast.sh nextjspickball "align-setup-slot-with-round baseline"
uptime                                                                      # load < 20 才繼續
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**（apply 1.1 實測，2026-12-08，起點 `a2b514a0898f0e800c2b3393073492a461802234`，雙鎖）：
  - `pnpm test`：前端 **257 檔／1589 測試**、後端 **29／244**、核心 **13／36**，全綠
  - 根目錄 `pnpm -r exec tsc --noEmit` exit 0；核心 `typecheck` exit 0；後端 `typecheck` exit 0
  - 前端 lint：**0 errors／3 warnings**
  - `playwright test --list`：**1116 tests in 53 files**（chromium／firefox／webkit／mobile-chrome／mobile-safari 各 193、i18n 89、recording 12、user-data 50）
  - `pnpm install` 後 `git status --porcelain` 為空；`/tmp/lock-fast.sh`、`/tmp/heavy-lock.sh` 皆存在
- **propose 時實測**：
  - `pnpm --dir …/nextjs-pickball exec playwright test --list`：**1058 tests in 53 files**
  - `DO_NOT_TRACK=1 openspec validate align-setup-slot-with-round --strict`：valid、0 issue
  - 各 ADDED Requirement 本文長度：match-stage 437、round-lifecycle 492（皆 ≤ 500）；兩條 MODIFIED 為主 spec 區塊的複本，各只改一句
- **完成後預期值**（相對於 1.1 的實測值，供 §6 對照）：前端 **＋1 檔／＋12 個 it**、後端與核心不變；`--list` **＋6**（propose 時推算前兩個 change 合併後為 1111；1.1 實測為 1116，故本 change 完成後應為 **1122 tests in 53 files**）；前端完成後應為 **258 檔／1601 測試**；lint errors／warnings 不變。verify 第 1 輪在 `remote-slot-entry.test.ts` 新增 1 個 it（regression guard），前端預期改為 **258 檔／1602 測試**（＋1 檔／＋13 個 it），`--list` 不變（1122）。
- **Initial commit hash**: `a2b514a0898f0e800c2b3393073492a461802234`（實際分支起點，已含前兩個 change 的合併與封存；propose 時的 `main` HEAD 為 `2d891585d89f75702e4652d38b35142d77118367`）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/align-setup-slot-with-round
```

## 注意事項

- **無新相依、無資料庫 migration、無新文案**；只改前端，`hono-pickball/**`、`packages/pickball-core/**`、`messages/*.json` 零修改；改動限 proposal Impact 與 design「既有測試檔變動清單」所列檔案。
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款）不含 `packages/pickball-core/test/**` 與 `hono-pickball/test/**`，另跑 `pnpm --dir …/packages/pickball-core typecheck` 與 `pnpm --dir …/hono-pickball typecheck`。以 exit code 為準，編輯器診斷不可信。
- 本 change 在主 repo（非 linked worktree）進行，Stop hook 對主 worktree 的 tsc 失敗會擋下：**每個 commit 都必須 tsc exit 0**（design D5 的寫法就是為此）。
- 重負載（全套 eslint、全套 vitest、build、dev server）一律雙鎖：`/tmp/lock-fast.sh nextjspickball "<說明>"` → `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。單檔或單目錄 vitest 不需鎖。
- **鎖腳本在暫存目錄**：propose 時（2026-12-08）`/tmp/lock-fast.sh` 存在、`/tmp/heavy-lock.sh` **不存在**（疑似重開機後消失）。1.1 發現任一腳本不存在時停下回報 coordinator，不得略過雙鎖直接跑重負載。
- **實作期間不執行 E2E**（使用者指示）：只做 `playwright test --list`；E2E 由 coordinator 在合併前一次跑。
- 清 process 只 kill 路徑含本 repo 的 PID（必要時以 `lsof -a -p <pid> -d cwd -Fn` 比對 cwd），**禁止 `pkill -f`**。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。後端測試在受限沙箱噴 `listen EPERM 127.0.0.1` 屬環境限制，放行後重跑。
- build／preview 前先停 dev server 並 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`；dev server 若改動 `next-env.d.ts`，結束後以 `git -C <repo> checkout -- nextjs-pickball/next-env.d.ts` 還原。
- apply 期間任何角色**不得執行 `openspec archive`**；封存由 coordinator 在合併後執行。
- commit 訊息不加任何 footer（不加 Claude-Session、Generated、Co-Authored-By）。
