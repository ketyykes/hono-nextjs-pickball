<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: target-score-lock-reason

> **本專案不使用 git worktree**（`followup-runbook-f1-f4.md`「沿用的使用者硬規則」第 5 條）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行）。

## Branch

- **Branch name**: `change/target-score-lock-reason`
- **Base branch**: `main`

> 分支由 coordinator 從 `main@17950c40`（「docs: runbook 記錄 V1～V5 裁決並續用於 V5、V2、V1」）建立並切換；leader 啟動時不要重建。propose 的 artifact commit 在本分支上。
> design「Context」與「既有測試檔變動清單」的行號皆以 `17950c40` 為準（apply §1.2 以分支起點重新核對）。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks §1.1）：

```bash
lsof -i :3005 -i :8787                                                     # 殘留 dev server：只 kill 路徑含 Desktop/project/nextjs-pickball 的 PID
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain   # 必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/target-score-lock-reason
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
/tmp/lock-fast.sh nextjspickball "target-score-lock-reason baseline"
uptime                                                                      # load < 20 才繼續
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**（propose 時未重跑全套單元測試，沿用 F3 合併後、F4 未改程式碼的已知基線；apply 1.1 實測後回填）：前端 255 檔／1538 測試、後端 29／240、核心 13／36 全綠；`pnpm -r exec tsc --noEmit` exit 0；lint 0 errors／3 warnings；`DO_NOT_TRACK=1 openspec validate --specs --strict` 0 ERROR／164 WARNING
- **propose 時實測**（2026-12-07，HEAD `17950c40`，load 2.1）：
  - `playwright test --list` **1027 tests in 51 files**
  - `pnpm --filter ./nextjs-pickball test --run lib/matchmaker/scoreboard-binding.test.ts i18n/hardcoded-han-final.test.ts i18n/hardcoded-han-matchmaker.test.ts`：3 檔 37 測試全綠
  - `/tmp` APFS 複本（`cp -cR`、刪 `.next`／`.open-next`）內：套用 tasks 2.1、2.2 的測試改動後同 3 檔 38 測試 **11 failed／27 passed**（真紅燈）；再套用 2.3 的實作後同 3 檔全綠，`nextjs-pickball/i18n/` 整目錄＋`components/matchmaker/RoundControls*` 共 26 檔 109 測試全綠，`pnpm -r exec tsc --noEmit` exit 0；只刪常數、不刪清單項目時 `hardcodedHan.test.ts` 1 failed／4 passed（design D6）
  - 同一複本 `openspec archive target-score-lock-reason -y` 成功，封存後 `validate --specs --strict` 0 ERROR／162 WARNING（design D9）。複本已刪除，主 repo 未改動任何程式碼
  - `DO_NOT_TRACK=1 openspec validate target-score-lock-reason --strict` valid（0 WARNING）
- **apply 1.1 實測**（2026-12-07，HEAD `1b84e0bed5cb2622de825e4ae337be186b6c7458`，分支起點 `17950c402724a70062fb208156cca88abe2d5b6a`，load 2.3）：`pnpm install` 後 `git status --porcelain` 空；雙鎖 `pnpm test` 前端 255 檔／1538、後端 29／240、核心 13／36 全綠；`pnpm -r exec tsc --noEmit`、核心 `typecheck`、後端 `typecheck` 皆 exit 0；雙鎖 lint 0 errors／3 warnings；`playwright test --list` 1027 tests in 51 files（chromium 176、firefox 176、webkit 176、mobile-chrome 176、mobile-safari 176、i18n 85、user-data 50、recording 12）
- **完成後預期值**（供 §4 對照）：前端 **255 檔／1539 測試**（新增 1 個 it）、後端 29／240、核心 13／36；`--list` 1027 tests in 51 files 不變；lint 0 errors／3 warnings 不變
- **Initial commit hash**：`17950c402724a70062fb208156cca88abe2d5b6a`（`main` HEAD＝分支起點）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/target-score-lock-reason
```

## 注意事項

- **無新相依、無 migration、不改翻譯檔**；改動限 proposal Impact 所列檔案（產品 3＋註解 2 檔（`RoundControls.tsx` 第 56、100 行、`nextjs-pickball/hooks/useRoundStore.ts`；後者由 coordinator 依 design Open Questions 5 擴大）、測試 4）。
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款）不含 `packages/pickball-core/test/**` 與 `hono-pickball/test/**`，另跑兩者的 `typecheck`。以 exit code 為準，編輯器診斷不可信。
- 本 change 在主 repo（非 linked worktree）進行，Stop hook 對主 worktree 的 tsc 失敗會擋下：2.1、2.2 的 RED 只讓測試轉紅、不引入型別錯誤（`result.reason` 的讀取在 2.1 一併移除），三個 commit 都必須 tsc exit 0。
- 重負載（全套 eslint、全套 vitest、build、dev server）一律雙鎖：`/tmp/lock-fast.sh nextjspickball "<說明>"` → `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。dev server 不經 heavy.py（長駐），取鎖後背景啟動、用完 kill 再釋放鎖。
- **實作期間不執行 E2E**（使用者指示）：只做 `playwright test --list`；E2E 由 coordinator 在合併前一次跑。
- 清 process 只 kill 路徑含本 repo 的 PID（必要時以 `lsof -a -p <pid> -d cwd -Fn` 比對 cwd），**禁止 `pkill -f`**。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。後端測試在受限沙箱噴 `listen EPERM 127.0.0.1` 屬環境限制，放行後重跑。
- build／preview 前先停 dev server 並 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`；dev server 若改動 `next-env.d.ts`，結束後以 `git -C <repo> checkout -- nextjs-pickball/next-env.d.ts` 還原。
- apply 期間任何角色**不得執行 `openspec archive`**；封存由 coordinator 在合併後執行（tasks 4.9）。
