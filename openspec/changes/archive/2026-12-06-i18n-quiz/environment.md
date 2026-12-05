<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: i18n-quiz

> **本專案不使用 git worktree**（沿用 2026-09-03 使用者指示，runbook「執行模式」）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行；整批完成前不 push，D3）。

## Branch

- **Branch name**: `change/i18n-quiz`
- **Base branch**: `main`

> 分支由 coordinator 於 artifact commit 進 `main`、且 Wave 3 前一棒 L7 `i18n-guide-tour` 合併封存並刪分支之後建立並切換；leader 啟動時不要重建。
> propose 時 `main` HEAD 為 `56dcc98`「docs: runbook 記錄 L3 完成與交接事項」，盤點基準同此 commit（apply §1.2 以分支起點重新盤點）。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks §1.1）：

```bash
lsof -i :3005 -i :8787                                                     # 殘留 dev server：只 kill 路徑含 Desktop/project/nextjs-pickball 的 PID
ps aux | grep -E "next-server|wrangler|workerd|playwright" | grep -v grep
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/i18n-quiz main   # coordinator 執行一次
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain   # 必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/i18n-quiz
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next  # 切換分支後清 Turbopack 快取
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
/tmp/lock-fast.sh nextjspickball "i18n-quiz baseline"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**：（apply tasks 1.1 回填：分支起點的 `pnpm test` 三組檔數／測試數、`pnpm -r exec tsc --noEmit`、lint errors／warnings、`playwright test --list` 各 project 數量、清 `.next` 後 `pnpm build` 的前端路由表、`pnpm install` 後 lockfile 是否零變動）
  - propose 時參考值（`main@56dcc98`，L3 合併後的 runbook 品質基線）：前端 166 檔／1326 測試、後端 29／240、核心 13／36；E2E 949 tests（i18n 26）；L4～L7 合併後會增加，以 1.1 實測為準
  - **apply 1.1 實測（2026-12-06，`change/i18n-quiz@31300111`，雙鎖下執行）**：
    - `pnpm install`：Done，`git status --porcelain` 無輸出（lockfile 零變動）
    - `pnpm test`：前端 235 檔／1478 測試、後端 29／240、核心 13／36，全綠
    - `pnpm -r exec tsc --noEmit`：exit 0
    - `lint`：0 errors／3 warnings（`_correctIndex`、`_arg` ×2，皆既有）
    - `playwright test --list`：982 tests in 43 files（chromium／firefox／webkit／mobile-chrome／mobile-safari 各 173、user-data 49、recording 11、i18n 57）
    - 清 `.next` 後 `pnpm build` exit 0，前端路由表：ƒ `/_not-found`；● `/[locale]`（`/zh-TW`、`/en`）；ƒ `/[locale]/health`；● `/[locale]/login`、`/[locale]/matchmaker`、`/[locale]/matchmaker/{data,history,players,stats}`、`/[locale]/quiz`、`/[locale]/tour`（各兩語系）；ƒ `/[locale]/scoreboard`、`/api/[[...route]]`、Proxy (Middleware)
    - build 產物 gzip（題庫移入 RSC payload 前的對照）：`zh-TW/quiz.html` 14,726 B（gzip 4,048）、`en/quiz.html` 15,063 B（gzip 4,005）；`zh-TW/quiz.rsc` gzip 2,713、`en/quiz.rsc` gzip 2,658；含中文題庫的 client chunk 14,002 B（gzip 5,598）
- **Initial commit hash**：`31300111`（`main` HEAD，含 L7 合併 `423e2979` 與封存 `175cfb16`）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/i18n-quiz
```

## 注意事項

- 本 change 只動前端 workspace（見 proposal Impact），**無新相依、無 migration、不新增路由檔**；後端與核心套件不改。
- 單檔測試（免鎖；**`--run` 前不可加 `--`**；不要用 `pnpm --dir <root> --filter ./<ws>`）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款），以 exit code 為準，編輯器診斷不可信。
- **Stop hook 會擋主 worktree 的 tsc 紅燈**：3.1／3.2 的 RED 會讓 tsc 報 TS2554，RED 與對應 GREEN（3.3）MUST 在同一個 subagent 任務內連續完成。
- 重負載（全套 eslint、全套 vitest、build）一律雙鎖：`/tmp/lock-fast.sh nextjspickball "<說明>"` → `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。`/tmp` 重開機會清空，`/tmp/lock-fast.sh` 不存在時依 runbook「執行模式」重建。
- **實作期間不執行 E2E**（使用者 2026-12-05 指示）：新寫的 `tests/e2e/i18n/quiz.spec.ts` 只做 tsc 與 `playwright test --list`；執行由 coordinator 在合併前全瀏覽器 gate 一次跑（英文 E2E 在 `--project=i18n`）。
- 每次 build 前先停 dev server 再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
- Next 16 每次 dev／build 會印 `middleware` 棄用警告，為 D1 ② 的預期代價，不需處理。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
