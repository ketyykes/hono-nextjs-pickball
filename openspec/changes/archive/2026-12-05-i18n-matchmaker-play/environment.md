<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: i18n-matchmaker-play

> **本專案不使用 git worktree**（沿用 2026-09-03 使用者指示，見 runbook「執行模式」）。
> - schema 的 worktree 欄位在此填**主 repo 路徑**，apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> - 不得 `git worktree add`、不得自行切換分支、不得 `git merge`、不得 `git push`。合併由 coordinator 於驗收後執行；整批完成前不 push。

## Branch

- **Branch name**: `change/i18n-matchmaker-play`
- **Base branch**: `main`

> 分支建立的時機：artifact commit 進 `main`，且前一棒合併、封存並刪除分支之後，由 coordinator 建立並切換。leader 啟動時不要重建。
> - 合併順序依 Wave 3 裁定固定為 L4 → L5 → L6 → L7 → L8 → L9：L4 `i18n-scoreboard` 合併、封存並刪分支後才建立本分支（design Open Questions 3）。
> - propose 時 `main` HEAD 為 `56dcc98`「docs: runbook 記錄 L3 完成與交接事項」，盤點基準也是這個 commit。

## Setup commands

coordinator 建立分支，之後由 leader 在主 repo 執行（tasks §1.1）：

```bash
lsof -i :3005 -i :8787                                                     # 殘留 dev server：只 kill 路徑含 Desktop/project/nextjs-pickball 的 PID
ps aux | grep -E "next-server|wrangler|workerd|playwright" | grep -v grep
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/i18n-matchmaker-play main   # coordinator 執行一次
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain   # 必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/i18n-matchmaker-play
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next  # 切換分支後清 Turbopack 快取
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
/tmp/lock-fast.sh nextjspickball "i18n-matchmaker-play baseline"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**（2026-12-05，tasks 1.1 實測，雙鎖下執行）：
  - `pnpm test`：前端 181 檔／1358 測試、後端 29／240、核心 13／36，全綠。
  - 三段型別檢查：`pnpm -r exec tsc --noEmit`、`hono-pickball typecheck`、`pickball-core typecheck` 皆 exit 0。
  - lint：0 errors／3 warnings。
  - `playwright test --list`：957 tests（chromium／firefox／webkit／mobile-chrome／mobile-safari 各 173、user-data 49、recording 11、i18n 32）。
  - build 路由表：● `/[locale]`、`/[locale]/login`、`/[locale]/matchmaker`（含 data、history、players、stats）、`/[locale]/quiz`、`/[locale]/tour` 兩語系；ƒ `/_not-found`、`/[locale]/health`、`/[locale]/scoreboard`、`/api/[[...route]]`、Proxy (Middleware)。後端 `wrangler deploy --dry-run` 成功。
  - lockfile：`pnpm install` 後零變動。
- **Initial commit hash**：`2c0fa65`（分支建立時的 `main` HEAD）。
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，不是 linked worktree）

## Teardown

合併回 `main`、經 coordinator 獨立驗證並 archive 之後，由 coordinator 執行。apply 完成時**不要**執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/i18n-matchmaker-play
```

## 注意事項

- **範圍**：本 change 只動前端 workspace `nextjs-pickball`（見 proposal Impact）。
  - 不改 `packages/pickball-core`、`hono-pickball`。
  - **無新相依、無 migration、不新增路由檔**。
- **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`
  - 免鎖。
  - **`--run` 前不可加 `--`**。
  - 不要用 `pnpm --dir <root> --filter ./<ws>`。
- **型別檢查**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`，與 Stop hook 相同。
  - 前端 tsconfig 的 include 涵蓋所有測試檔，所以 design「既有測試檔變動清單」第 3 項的 import 替換會由這個指令驗證。
  - 以 exit code 為準，編輯器診斷不可信。
- **Stop hook 會擋主 worktree 的 tsc 紅燈**：新測試檔匯入尚不存在的符號時，RED 屬型別錯誤。RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成。
- **重負載一律雙鎖**（全套 eslint、全套 vitest、build）：
  1. `/tmp/lock-fast.sh nextjspickball "<說明>"`
  2. 以 `uptime` 確認 load < 20。
  3. `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>`
  4. `/tmp/heavy-lock.sh release nextjspickball`

  `/tmp` 重開機會清空。`/tmp/lock-fast.sh` 不存在時，依 runbook「執行模式」重建。
- **實作期間不執行 E2E**（使用者 2026-12-05 指示）：
  - 新寫的 `tests/e2e/i18n/matchmaker-play.spec.ts` 與修改後的 `routing.spec.ts` 只做 tsc 與 `playwright test --list`。
  - 實際執行由 coordinator 在合併前的全瀏覽器 gate 一次跑。英文 E2E 在 `--project=i18n`。
- **preview 矩陣**：在最終 HEAD 跑（tasks 7.6，runbook 教訓 13）。
- **build 前**：每次 build 前先停 dev server，再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
- **預期的警告**：Next 16 每次 dev／build 會印 `middleware` 棄用警告，這是 D1 的預期代價，不需處理。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put），只允許 `--local`、`--dry-run`。
- **測試帳密**不得寫進任何會被 commit 的檔案或 commit 訊息。
- **commit 訊息**不加任何 attribution／footer 行。
