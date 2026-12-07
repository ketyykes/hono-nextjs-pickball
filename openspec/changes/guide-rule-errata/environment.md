<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: guide-rule-errata

> **本專案不使用 git worktree**（`followup-runbook-f1-f4.md`「沿用的使用者硬規則」第 5 條）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行）。

## Branch

- **Branch name**: `change/guide-rule-errata`
- **Base branch**: `main`

> 分支由 coordinator 從 `main@483c4f3b`（「docs: runbook 記錄 V5 完成」）建立並切換；leader 啟動時不要重建。propose 的 artifact commit 在本分支上。
> design「Context」與「既有測試檔變動清單」的行號皆以 `483c4f3b` 為準（apply §1.2 以分支起點重新核對）。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks §1.1）：

```bash
lsof -i :3005 -i :8787                                                     # 殘留 dev server：只 kill 路徑含 Desktop/project/nextjs-pickball 的 PID
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain   # 必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/guide-rule-errata
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
/tmp/lock-fast.sh nextjspickball "guide-rule-errata baseline"
uptime                                                                      # load < 20 才繼續
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**（propose 時未重跑全套單元測試，沿用 V5 合併後的已知基線；apply 1.1 實測後回填）：前端 255 檔／1539 測試、後端 29／240、核心 13／36 全綠；`pnpm -r exec tsc --noEmit` exit 0；lint 0 errors／3 warnings；`DO_NOT_TRACK=1 openspec validate --specs --strict` 0 ERROR／162 WARNING
- **propose 時實測**（2026-12-07，HEAD `483c4f3b`，load 2.3～5.3）：
  - `playwright test --list` **1027 tests in 51 files**
  - `DO_NOT_TRACK=1 openspec validate --specs --strict`：0 ERROR／162 WARNING（主 repo）
  - `/tmp` APFS 複本（`cp -cR`、刪 `.next`／`.open-next`）內：套用 tasks 2.1 的測試改動後 `data/quiz/questions.rules.test.ts`＋`messages/guide-rules.test.ts` **2 檔 21 測試 3 failed／18 passed**（真紅燈，design D3）；套用 2.2 的內容改動後兩檔全綠、快照 1 failed，`-u` 後全綠且機械比對相符（design D4）；`messages/`、`data/quiz/`、`app/[locale]/page*` 11 檔 49 測試與 `components/guide`、`components/quiz`、`app/`、`i18n/`、`hooks/useQuiz` 58 檔 144 測試全綠；`pnpm -r exec tsc --noEmit` exit 0
  - 同一複本 `openspec archive guide-rule-errata -y` 成功（Totals: + 0, ~ 2, - 0, → 0），封存後 `validate --specs --strict` **0 ERROR／162 WARNING**；`quiz`（12 Requirement／40 Scenario）、`pickleball-guide-page`（19／76）python 計數法「無重複」。複本已刪除，主 repo 未改動任何程式碼
  - `DO_NOT_TRACK=1 openspec validate guide-rule-errata --strict` valid（0 WARNING）
- **apply 1.1 實測**（2026-12-07，分支 `change/guide-rule-errata` HEAD `cc6341b8537cb84084fa3ce7e422b9372615d16b`，起點 `483c4f3b3f64d15dd68e95d0e3bf7502a81bbd58`，load 1.8～9.8）：`pnpm install` 後 `git status --porcelain` 為空；雙鎖 `pnpm test` exit 0：前端 **255 檔／1539 測試**、後端 **29／240**、核心 **13／36** 全綠；`pnpm -r exec tsc --noEmit` exit 0；雙鎖 `lint` exit 0，**0 errors／3 warnings**；`playwright test --list` **1027 tests in 51 files**（chromium、firefox、webkit、mobile-chrome、mobile-safari 各 176，i18n 85，user-data 50，recording 12）；:3005／:8787 無監聽
- **完成後預期值**（供 §3 對照）：前端 **255 檔／1542 測試**（新增 3 個 it）、後端 29／240、核心 13／36；`--list` 1027 tests in 51 files 不變；lint 0 errors／3 warnings 不變
- **Initial commit hash**：`483c4f3b3f64d15dd68e95d0e3bf7502a81bbd58`（`main` HEAD＝分支起點）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/guide-rule-errata
```

## 注意事項

- **無新相依、無 migration**；改動限 proposal Impact 所列檔案（內容 4、測試 2、快照 1）。
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款）。以 exit code 為準，編輯器診斷不可信。
- 本 change 在主 repo（非 linked worktree）進行，Stop hook 對主 worktree 的 tsc 失敗會擋下：2.1 的 RED 只讓測試轉紅、不引入型別錯誤，每個 commit 都必須 tsc exit 0。
- 重負載（全套 eslint、全套 vitest、build、dev server）一律雙鎖：`/tmp/lock-fast.sh nextjspickball "<說明>"` → `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。dev server 不經 heavy.py（長駐），取鎖後背景啟動、用完 kill 再釋放鎖。
- **實作期間不執行 E2E**（使用者指示）：只做 `playwright test --list`；E2E 由 coordinator 在合併前一次跑。
- 清 process 只 kill 路徑含本 repo 的 PID（必要時以 `lsof -a -p <pid> -d cwd -Fn` 比對 cwd），**禁止 `pkill -f`**。gate 前依 runbook 教訓 24 清光含 `nextjs-pickball` 或 `pickball-main` 路徑的殘留 workerd／wrangler／next-server。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
- build／preview 前先停 dev server 並 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`；dev server 若改動 `next-env.d.ts`，結束後以 `git -C <repo> checkout -- nextjs-pickball/next-env.d.ts` 還原。
- apply 期間任何角色**不得執行 `openspec archive`**；封存由 coordinator 在合併後執行（tasks 3.9）。
