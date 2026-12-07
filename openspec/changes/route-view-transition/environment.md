<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: route-view-transition

> **本專案不使用 git worktree**（`followup-runbook-f1-f4.md`「沿用的使用者硬規則」第 5 條）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行）。

## Branch

- **Branch name**: `change/route-view-transition`
- **Base branch**: `main`

> 分支由 coordinator 從 `main@74f09d80`（「docs: runbook 記錄 V2 完成與 i18n 對照結果」）建立並切換；leader 啟動時不要重建。propose 的 artifact commit 在本分支上。
> design「Context」的行號皆以 `74f09d80` 為準（apply §1.2 以分支起點重新核對）。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks §1.1）：

```bash
lsof -i :3005 -i :8787                                                     # 殘留 dev server：只 kill cwd 在本 repo 的 PID（lsof -a -p <pid> -d cwd -Fn）
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain   # 必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/route-view-transition
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
/tmp/lock-fast.sh nextjspickball "route-view-transition baseline"
uptime                                                                      # load < 20 才繼續
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**（propose 時未重跑全套單元測試，沿用 V2 合併後的已知基線；apply 1.1 實測後回填）：前端 255 檔／1542 測試、後端 29／240、核心 13／36 全綠；`pnpm -r exec tsc --noEmit` exit 0；lint 0 errors／3 warnings；`DO_NOT_TRACK=1 openspec validate --specs --strict` 0 ERROR／162 WARNING
- **propose 時實測**（2026-12-07，HEAD `74f09d80`，load 2～7）：
  - `playwright test --list` **1027 tests in 51 files**（主 repo）
  - `DO_NOT_TRACK=1 openspec validate --specs --strict`：0 ERROR／162 WARNING（主 repo）
  - `/tmp/pickball-vt` APFS 複本（`cp -cR`、刪 `.next`）：以等價探針（臨時 spec，未進 repo）跑 chromium——`main` 六個操作 `startViewTransition` **皆 0 次**；加上 `update` 後 dev 下皆量到正確 types 與 `--slide-offset`，reduced motion 下時長皆 0；firefox、webkit、mobile-chrome、mobile-safari 皆支援且方向正確；`next build` 路由表與 V2 封存紀錄相同；`next start` 下 9 情境 × 4 輪 **36／36** 第 1 次就播放（design D1、D4）。複本內另以除錯版 React 確認 dev 漏播成因。複本已刪除，殘留 server 已依 cwd 清除
  - `/tmp/pickball-archive` APFS 複本：`openspec archive route-view-transition -y` 成功（Totals: + 2, ~ 2, - 0, → 0）；封存後 `validate --specs --strict` **0 ERROR／161 WARNING**；`tour-experience`（12 Requirement／35 Scenario）、`site-navbar`（10／60）python 計數法「無重複」。複本已刪除
  - `DO_NOT_TRACK=1 openspec validate route-view-transition --strict` valid（0 WARNING）
- **apply 1.1 實測**（2026-12-07，起點 `768105653228996ebaf5e12c2302128949be882e`＝propose commit，其父為 `74f09d80`，load 1.7～8.7）：`pnpm install` 後 `git status --porcelain` 為空；雙鎖 `pnpm test` 前端 255 檔／1542、後端 29／240、核心 13／36 全綠；`pnpm -r exec tsc --noEmit` exit 0；雙鎖 lint 0 errors／3 warnings；`playwright test --list` 1027 tests in 51 files（chromium、firefox、webkit、mobile-chrome、mobile-safari 各 176，i18n 85，user-data 50，recording 12）
- **完成後預期值**（供 §3 對照）：前端 255 檔／1542 測試、後端 29／240、核心 13／36（**皆不變**）；`--list` **1058 tests in 53 files**（五個瀏覽器 project 各 182、i18n 86、user-data 50、recording 12）；lint 0 errors／3 warnings 不變
- **Initial commit hash**：`74f09d80c6b211811cb310cc31f83e3bd470b0ca`（`main` HEAD＝分支起點）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/route-view-transition
```

## 注意事項

- **無新相依、無 migration**；改動限 proposal Impact 所列檔案（產品 3、新測試 3）。
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款）。以 exit code 為準，編輯器診斷不可信。新 helper 與 spec 在 `nextjs-pickball/tsconfig.json` 的 include 內，RED commit 也必須 tsc exit 0（只讓 E2E 轉紅，不引入型別錯誤）。
- 本 change 在主 repo（非 linked worktree）進行，Stop hook 對主 worktree 的 tsc 失敗會擋下。
- 重負載（全套 eslint、全套 vitest、build、dev server、E2E）一律雙鎖：`/tmp/lock-fast.sh nextjspickball "<說明>"` → `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。dev server 不經 heavy.py（長駐），取鎖後背景啟動、用完 kill 再釋放鎖。
- **apply 期間不執行任何 E2E**（coordinator 2026-12-07 裁決，design Open Questions 2）：只做 `playwright test --list`；E2E 只在合併前 gate（3.6）與 preview（3.7）由 coordinator 跑。
- 清 process 只 kill cwd 在本 repo（或 `/tmp/<複本>`）的 PID（`lsof -a -p <pid> -d cwd -Fn`），**禁止 `pkill -f`**。每次跑完 E2E 依 runbook 教訓 24 清光 cwd 含 `nextjs-pickball` 或 `/tmp/pickball-` 的殘留 workerd／wrangler／next-server。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
- build／preview 前先停 dev server 並 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`；dev server 若改動 `next-env.d.ts`，結束後以 `git -C <repo> checkout -- nextjs-pickball/next-env.d.ts` 還原。
- apply 期間任何角色**不得執行 `openspec archive`**；封存由 coordinator 在合併後執行（tasks 3.9）。
