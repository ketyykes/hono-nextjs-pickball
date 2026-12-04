<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: i18n-routing-foundation

> **本專案不使用 git worktree**（沿用 2026-09-03 使用者指示，runbook「執行模式」）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行；整批完成前不 push，D3）。

## Branch

- **Branch name**: `change/i18n-routing-foundation`
- **Base branch**: `main`

> 分支由 coordinator 於 artifact commit 進 `main` 之後建立並切換（propose 時 `main` HEAD 為 `a537302`「docs: runbook 記錄 S1 由 coordinator 代驗、終點為 push 前」，盤點基準為程式碼相同的 `ff34ef2`）；leader 啟動時不要重建。`openspec/changes/` 下沒有其他進行中的 change。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks §1.1）：

```bash
lsof -i :3005 -i :8787                                                     # 殘留 dev server：只 kill 路徑含 Desktop/project/nextjs-pickball 的 PID
ps aux | grep -E "next-server|wrangler|workerd|playwright" | grep -v grep
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/i18n-routing-foundation main   # coordinator 執行一次
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain   # 必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/i18n-routing-foundation
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next  # 切換分支後清 Turbopack 快取
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
/tmp/lock-fast.sh nextjspickball "i18n-routing-foundation baseline"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**（2026-12-04 tasks 1.1 於 `5a9554a` 雙鎖實測）：前端 138 檔／1258 測試、後端 28／238、核心 10／31 全綠；tsc 三段（`-r exec tsc`、hono typecheck、core typecheck）皆 exit 0；lint 0 errors／3 warnings；`playwright test --list` 922 tests in 29 files（chromium／firefox／webkit／mobile-chrome／mobile-safari 各 173、user-data 49、recording 8）。
  build 路由表：○ `/`、`/_not-found`、`/login`、`/matchmaker`（含 data／history／players／stats）、`/quiz`、`/tour`；ƒ `/api/[[...route]]`、`/health`、`/scoreboard`。
  HTML gzip（`gzip -9 -c <檔> | wc -c`）：`index.html` 20,749 B、`matchmaker.html` 3,592 B（runbook 基線的 20,851／3,596 為不同壓縮參數，C14 以本行為比較基準）。
- **Initial commit hash**：`5a9554a`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next   # 路由樹在 L1 前後不同，切換後必清
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/i18n-routing-foundation
```

## 注意事項

- 本 change 只動前端（見 proposal Impact），**不碰後端與核心**，無 migration；唯一新相依為 `next-intl@^4.16.3`。
- **`.next` 清除規則**（design 對應 Decision）：搬移或新增路由檔後、在 L1 前後的分支間切換後、每次 build／全瀏覽器 gate／preview 前，先停 dev server 再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。漏清的症狀是 dev server panic（`AppPageLoaderTree no longer exists`）、瀏覽器無限重新整理、E2E 大量「waiting for navigation to finish」逾時。
- 單檔測試（免鎖）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（**`--run` 前不可加 `--`**；不要用 `pnpm --dir <root> --filter ./<ws>`）。
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款）；以 exit code 為準，編輯器診斷不可信。
- **Stop hook 會擋主 worktree 的 tsc 紅燈**：新模組的 RED 屬型別錯誤，RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成。
- 重負載（E2E、eslint 全套、全套 vitest、build）一律雙鎖：`/tmp/lock-fast.sh nextjspickball "<說明>"` → `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。`/tmp/lock-fast.sh` 已存在（tasks 1.4 於 2026-12-04 確認），無需重建。
- E2E 前後 MUST 清殘留 process，只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，禁止 `pkill -f`。英文 E2E 只在 `--project=i18n` 執行；錄影情境在 `--project=recording`。
- Next 16 每次 dev／build 會印 `middleware` 棄用警告，為 D1 ② 的預期代價，不需處理。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
- View Transition 手動驗收（tasks 8.10）由 coordinator 或使用者在桌面 Chrome 執行，合併前必做。
