<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: add-round-scoring-mode

> **本專案不使用 git worktree**（使用者硬規則，見 `docs/followup-runbook-f1-f4.md`「沿用的使用者硬規則」第 5 條）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行）。

## Branch

- **Branch name**: `change/add-round-scoring-mode`
- **Base branch**: `main`

> **前提**：`add-rally-scoring-mode` 已合併封存後，才由 coordinator 從當時的 `main` 建立本分支並切換；leader 啟動時不要重建。propose 時 `main` HEAD 為 `2d891585d89f75702e4652d38b35142d77118367`（尚未包含 `add-rally-scoring-mode`），design「Context」表的檔案位置以此為準，apply 1.2 以分支起點重新核對。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks 1.1）：

```bash
lsof -i :3005 -i :8787                                                      # 殘留 dev server：只 kill 路徑含 Desktop/project/nextjs-pickball 的 PID
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain    # 必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/add-round-scoring-mode
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
ls /tmp/lock-fast.sh /tmp/heavy-lock.sh                                     # 兩者都要存在，見「注意事項」
/tmp/lock-fast.sh nextjspickball "add-round-scoring-mode baseline"
uptime                                                                      # load < 20 才繼續
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**（apply 1.1 實測，2026-12-08，分支起點 `95150c850c77da73311c2f57d8adbe7efc451f44`，雙鎖 `pnpm test` exit 0）：
  - 前端 **257 檔／1564 tests**、後端 **29 檔／242 tests**、核心 **13 檔／36 tests**，全綠
  - 根目錄 `pnpm -r exec tsc --noEmit` exit 0；核心 `typecheck` exit 0；後端 `typecheck` exit 0
  - 雙鎖前端 lint：**0 errors／3 warnings**
  - `playwright test --list`：**1095 tests in 53 files**（chromium／firefox／webkit／mobile-chrome／mobile-safari 各 189、i18n 88、user-data 50、recording 12）
  - `pnpm install` 後 `git status --porcelain` 為空
- **propose 時實測**：
  - `pnpm --dir …/nextjs-pickball exec playwright test --list`：**1058 tests in 53 files**
  - `DO_NOT_TRACK=1 openspec validate add-round-scoring-mode --strict`：valid、0 issue
  - 各 ADDED Requirement 本文長度：round-lifecycle 415、306、244、344；match-stage 339、276、318、148、192；scoreboard 262（皆 ≤ 500）
  - `/tmp` APFS 複本內只加回合欄位與 `RoundSettings` 欄位後跑 tsc：19 個既有測試／fixture 檔報錯（design「既有測試檔變動清單」），複本已刪除
- **完成後預期值**（相對於 1.1 的實測值，供 §9 對照）：前端 **＋0 檔／＋23 個 it**、後端 **＋0 檔／＋2 個 it**、核心不變；`--list` **＋21**；lint errors／warnings 不變。依 1.1 實測重算：前端 **257 檔／1587**、後端 **29 檔／244**、核心 **13 檔／36**、`--list` **1116 tests in 53 files**（propose 時推算的 1090→1111 以 `add-rally-scoring-mode` 合併前的預估為底；其 verify 多補 1 個 E2E，實際合併後為 1095，見 design Open Questions 2）。
- **verify 修正後的預期值**（2026-12-08）：前端新增 2 個 regression guard it（`e674704a`），前端預期改為 **257 檔／1589**（相對 1.1 為 ＋0 檔／＋25 個 it）；後端 29／244、核心 13／36、`--list` 1116 不變。
- **Initial commit hash**: `95150c850c77da73311c2f57d8adbe7efc451f44`（分支起點，`main` 已含 `add-rally-scoring-mode` 的合併與封存；propose 時的 `main` HEAD 為 `2d891585d89f75702e4652d38b35142d77118367`）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/add-round-scoring-mode
```

## 注意事項

- **無新相依、無資料庫 migration、不新增核心錯誤碼**；改動限 proposal Impact 與 design「既有測試檔變動清單」所列檔案。
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款）不含 `packages/pickball-core/test/**` 與 `hono-pickball/test/**`，另跑 `pnpm --dir …/packages/pickball-core typecheck` 與 `pnpm --dir …/hono-pickball typecheck`。以 exit code 為準，編輯器診斷不可信。
- 本 change 在主 repo（非 linked worktree）進行，Stop hook 對主 worktree 的 tsc 失敗會擋下：**每個 commit 都必須 tsc exit 0**（design D8 的型別先行寫法就是為此）。
- 重負載（全套 eslint、全套 vitest、build、dev server）一律雙鎖：`/tmp/lock-fast.sh nextjspickball "<說明>"` → `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。單檔或單目錄 vitest 不需鎖。
- **鎖腳本在暫存目錄**：propose 時（2026-12-08）`/tmp/lock-fast.sh` 存在、`/tmp/heavy-lock.sh` **不存在**（疑似重開機後消失）。1.1 發現任一腳本不存在時停下回報 coordinator，不得略過雙鎖直接跑重負載。
- **實作期間不執行 E2E**（使用者指示）：只做 `playwright test --list`；E2E 由 coordinator 在合併前一次跑。
- 清 process 只 kill 路徑含本 repo 的 PID（必要時以 `lsof -a -p <pid> -d cwd -Fn` 比對 cwd），**禁止 `pkill -f`**。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。後端測試在受限沙箱噴 `listen EPERM 127.0.0.1` 屬環境限制，放行後重跑。
- build／preview 前先停 dev server 並 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`；dev server 若改動 `next-env.d.ts`，結束後以 `git -C <repo> checkout -- nextjs-pickball/next-env.d.ts` 還原。
- apply 期間任何角色**不得執行 `openspec archive`**；封存由 coordinator 在合併後執行。
- commit 訊息不加任何 footer（不加 Claude-Session、Generated、Co-Authored-By）。
