<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: post-i18n-cleanup

> **本專案不使用 git worktree**（`followup-runbook-f1-f4.md`「沿用的使用者硬規則」第 5 條）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行）。

## Branch

- **Branch name**: `change/post-i18n-cleanup`
- **Base branch**: `main`

> 分支由 coordinator 從 `main@bce9ba37`（「docs: runbook 教訓編號依序排列」）建立並切換；leader 啟動時不要重建。propose 的 artifact commit 在本分支上。
> design「Context」與「既有測試檔變動清單」的行號皆以 `bce9ba37` 為準（apply §1.2 以分支起點重新核對）。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks §1.1）：

```bash
lsof -i :3005 -i :8787                                                     # 殘留 dev server：只 kill 路徑含 Desktop/project/nextjs-pickball 的 PID
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain   # 必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/post-i18n-cleanup
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
/tmp/lock-fast.sh nextjspickball "post-i18n-cleanup baseline"
uptime                                                                      # load < 20 才繼續
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**（propose 時未重跑全套單元測試，沿用 F2 合併後的已知基線；apply 1.1 實測後回填）：前端 255 檔／1538 測試、後端 29／240、核心 13／36 全綠；`pnpm -r exec tsc --noEmit` exit 0；lint 0 errors／3 warnings；`DO_NOT_TRACK=1 openspec validate --specs --strict` 0 ERROR／164 WARNING
- **propose 時實測**（2026-12-07，HEAD `bce9ba37`，load 2.2～2.4）：`playwright test --list` **1027 tests in 51 files**；`pnpm --filter ./nextjs-pickball test --run i18n/hardcodedHan.test.ts i18n/hardcoded-han-final.test.ts` 2 檔 6 測試全綠（另於允許清單暫加 `nextjs-pickball/` 目錄項目實測過期檢查，結果見 design Context 第 6 列，實測後已還原，工作樹乾淨）；`DO_NOT_TRACK=1 openspec validate post-i18n-cleanup --strict` valid
- **apply 1.1 實測**（2026-12-07，HEAD `4db133a3419f69de00525b6333f0ac53f1cf040b`，分支起點 `bce9ba37218023c865048c19a138e878a218f70c`，load 5.5）：`pnpm install` 後工作樹乾淨；雙鎖 `pnpm test` 前端 255／1538、後端 29／240、核心 13／36 全綠；`pnpm -r exec tsc --noEmit`、核心 `typecheck`、後端 `typecheck` 皆 exit 0；雙鎖 lint 0 errors／3 warnings；`--list` 1027 tests in 51 files（chromium、firefox、webkit、mobile-chrome、mobile-safari 各 176，i18n 85，user-data 50，recording 12）。與基線相同
- **完成後預期值**（供 §6 對照）：單元測試檔數與測試數**皆不變**（前端 255／1538、後端 29／240、核心 13／36）——本 change 只改既有測試、不新增 it；`--list` 1027 tests in 51 files 不變
- **Initial commit hash**：`bce9ba37218023c865048c19a138e878a218f70c`（`main` HEAD＝分支起點）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/post-i18n-cleanup
```

## 注意事項

- **無新相依、無 migration、不改翻譯檔與允許清單資料**；改動限 proposal Impact 所列 15 檔。
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款）不含 `hono-pickball/test/**` 與 `packages/pickball-core/test/**`，另跑兩者的 `typecheck`。以 exit code 為準，編輯器診斷不可信。
- 本 change 在主 repo（非 linked worktree）進行，Stop hook 對主 worktree 的 tsc 失敗會擋下：A 組先改 5 個測試為 `!== null`（2.1）再收窄型別（2.2），兩個 commit 都必須 tsc exit 0。
- 重負載（全套 eslint、全套 vitest、build、dev server）一律雙鎖：`/tmp/lock-fast.sh nextjspickball "<說明>"` → `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。dev server 不經 heavy.py（長駐），取鎖後背景啟動、用完 kill 再釋放鎖。
- **實作期間不執行 E2E**（使用者指示）：只做 `playwright test --list`；E2E 由 coordinator 在合併前一次跑。
- 清 process 只 kill 路徑含本 repo 的 PID（必要時以 `lsof -a -p <pid> -d cwd -Fn` 比對 cwd），**禁止 `pkill -f`**。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。後端測試在受限沙箱噴 `listen EPERM 127.0.0.1` 屬環境限制，放行後重跑。
- build／preview 前先停 dev server 並 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`；dev server 若改動 `next-env.d.ts`，結束後以 `git -C <repo> checkout -- nextjs-pickball/next-env.d.ts` 還原。
