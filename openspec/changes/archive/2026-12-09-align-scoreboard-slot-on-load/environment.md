<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: align-scoreboard-slot-on-load

> **本專案不使用 git worktree**（使用者硬規則，見 `docs/followup-runbook-f1-f4.md`「沿用的使用者硬規則」第 5 條）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行）。

## Branch

- **Branch name**: `change/align-scoreboard-slot-on-load`
- **Base branch**: `main`

> 由 coordinator 從當時的 `main` 建立本分支並切換；leader 啟動時不要重建。propose 時 `main` HEAD 為 `ce83ba7b3e8100a9a70e45e2f8fbdf5fc06dd46f`（已含 `align-setup-slot-with-round` 的合併與封存），design「Context」表的檔案位置以此為準，apply 1.2 以分支起點重新核對。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks 1.1）：

```bash
lsof -i :3005 -i :8787                                                      # 殘留 dev server：只 kill 路徑含 Desktop/project/nextjs-pickball 的 PID
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain    # 必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/align-scoreboard-slot-on-load
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
ls /tmp/lock-fast.sh /tmp/heavy-lock.sh                                     # 兩者都要存在，見「注意事項」
/tmp/lock-fast.sh nextjspickball "align-scoreboard-slot-on-load baseline"
uptime                                                                      # load < 20 才繼續
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**（propose 時的基線，2026-12-09，`main@ce83ba7b`；全套 vitest 與 lint 為 C3 合併後 coordinator 實測值，本次 propose 未重跑重負載指令；apply 1.1 以雙鎖重新實測並回填）：
  - `pnpm test`：前端 **258 檔／1602 測試**、後端 **29／244**、核心 **13／36**，全綠
  - 前端 lint：**0 errors／3 warnings**
  - `playwright test --list`：**1122 tests in 53 files**（propose 時實測）
  - `DO_NOT_TRACK=1 openspec validate --specs --strict`：**0 ERROR／161 WARNING**（propose 時實測；150 則為 Requirement 本文超過 500 字、11 則為 Purpose 佔位）
- **apply 1.1 實測**（2026-12-09，分支起點 `main@18460d6b538817a47f4b005a1b3eda08e717e46c`，雙鎖、load < 20）：
  - `pnpm install` 後 `git status --porcelain` 為空；`/tmp/lock-fast.sh`、`/tmp/heavy-lock.sh` 皆存在
  - `pnpm test`：前端 **258 檔／1602 測試**、後端 **29／244**、核心 **13／36**，全綠（後端未出現 `listen EPERM`）
  - 根目錄 `pnpm -r exec tsc --noEmit`、核心 `typecheck`、後端 `typecheck`：皆 exit 0
  - 前端 lint：**0 errors／3 warnings**
  - `playwright test --list`：**1122 tests in 53 files**（chromium、firefox、webkit、mobile-chrome、mobile-safari 各 194；i18n 89；user-data 51；recording 12）
  - `DO_NOT_TRACK=1 openspec validate --specs --strict`：**0 ERROR／161 WARNING**
  - 與 propose 基線完全相同，「完成後預期值」不需重算
- **propose 時實測**：
  - `DO_NOT_TRACK=1 openspec validate align-scoreboard-slot-on-load --strict`：valid、0 issue
  - 各 ADDED Requirement 本文長度：match-stage「依目前回合判定綁定槽是否需要對齊」481；scoreboard「綁定場次的計分板頁重讀本輪設定的時機」489、「本機綁定場次的計分板頁對齊本輪設定」378、「雲端綁定場次的計分板頁對齊本輪設定」459（皆 ≤ 500）
  - MODIFIED 區塊（python 從主 spec 整段複製後比對）：match-stage「尚未開打的計分板槽對齊該輪設定」37 行對 37 行、1 行不同（本文 483 ≤ 500）；scoreboard「對戰場次綁定與失效處理」69 對 69、2 行不同；「登入時獨立計分板以雲端為準」167 對 168、1 行不同＋1 行新增；三個區塊尾端皆無 `---`
  - ADDED 的 Requirement 與 Scenario 標題和主 spec 既有標題無逐字重複；delta 內無重複標題
- **完成後預期值**（相對於 1.1 的實測值，供 §7 對照）：前端 **＋1 檔／＋15 個 it**（§2 3、§3 5、§4 1、§5 6），後端與核心不變——以上述基線為準即 **259 檔／1617 測試**；`--list` **＋22**（`specs/` 4 個 × 5 個瀏覽器 project＋`user-data/` 2 個），即 **1144 tests in 53 files**；lint errors／warnings 不變；封存後 spec 警告數不多於 161。
- **Initial commit hash**: `18460d6b538817a47f4b005a1b3eda08e717e46c`（apply 1.1 確認的實際分支起點，含本 change 的 artifact commit；propose 時 `main` HEAD 為 `ce83ba7b3e8100a9a70e45e2f8fbdf5fc06dd46f`）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/align-scoreboard-slot-on-load
```

## 注意事項

- **無新相依、無資料庫 migration、無新文案、無新 storage key、無資料形狀變更**；只改前端，`hono-pickball/**`、`packages/pickball-core/**`、`messages/*.json`、`components/scoreboard/**`、`lib/scoreboard/**` 零修改；不新增 `hooks/` 下的檔案（design D7）；改動限 proposal Impact 與 design「既有測試檔變動清單」所列檔案。
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款）不含 `packages/pickball-core/test/**` 與 `hono-pickball/test/**`，另跑 `pnpm --dir …/packages/pickball-core typecheck` 與 `pnpm --dir …/hono-pickball typecheck`。以 exit code 為準，編輯器診斷不可信。
- 本 change 在主 repo（非 linked worktree）進行，Stop hook 對主 worktree 的 tsc 失敗會擋下：**每個 commit 都必須 tsc exit 0**（design D8 的寫法就是為此）。
- 重負載（全套 eslint、全套 vitest、build、dev server）一律雙鎖：`/tmp/lock-fast.sh nextjspickball "<說明>"` → `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。單檔或單目錄 vitest 不需鎖。
- **鎖腳本在暫存目錄**：propose 時（2026-12-09）`/tmp/heavy-lock.sh` 存在、`/tmp/lock-fast.sh` **不存在**。1.1 發現任一腳本不存在時停下回報 coordinator，不得略過雙鎖直接跑重負載。
- **實作期間不執行 E2E**（使用者指示）：只做 `playwright test --list`；E2E 由 coordinator 在合併前一次跑。
- 清 process 只 kill 路徑含本 repo 的 PID（必要時以 `lsof -a -p <pid> -d cwd -Fn` 比對 cwd），**禁止 `pkill -f`**。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。後端測試在受限沙箱噴 `listen EPERM 127.0.0.1` 屬環境限制，放行後重跑。
- build／preview 前先停 dev server 並 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`；dev server 若改動 `next-env.d.ts`，結束後以 `git -C <repo> checkout -- nextjs-pickball/next-env.d.ts` 還原。
- apply 期間任何角色**不得執行 `openspec archive`**；封存由 coordinator 在合併後執行。
- commit 訊息不加任何 footer（不加 Claude-Session、Generated、Co-Authored-By）。
