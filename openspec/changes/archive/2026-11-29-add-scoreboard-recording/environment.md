<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: add-scoreboard-recording

> **本專案不使用 git worktree**（沿用 2026-09-03 使用者指示）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行）。

## Branch

- **Branch name**: `change/add-scoreboard-recording`
- **Base branch**: `main`

> 分支由 coordinator 於 apply 開始時建立並切換（預計分出點為 `main` HEAD `eab4e19`，即「封存 add-skills-and-levels-guide 並同步主 spec」）；leader 啟動時不要重建。`openspec/changes/` 下沒有其他進行中的 change。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks §1.1）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/add-scoreboard-recording main   # coordinator 執行一次
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain   # 只允許本 change 的 artifact 尚未 commit
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/add-scoreboard-recording
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
/tmp/lock-fast.sh nextjspickball "add-scoreboard-recording baseline"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**（2026-11-28，tasks 1.1，雙鎖下實跑）：
  - 前端 Vitest：122 files／1205 tests passed；後端：28 files／238 tests passed；核心：10 files／31 tests passed
  - typecheck：`pnpm -r exec tsc --noEmit`、`hono-pickball typecheck`、`pickball-core typecheck` 皆 exit 0
  - lint：0 errors、3 warnings
  - `playwright test --list`：chromium／firefox／webkit／mobile-chrome／mobile-safari 各 173、user-data 49，Total 914 tests in 28 files
  - `pnpm install` 後 lockfile 零變動
- **Initial commit hash**：`cd5bfa9`（`chore: 升級 Node 版本至 22.22.2`；artifact 規劃時預計的 `eab4e19` 之後 main 又多了 artifact commit `374f6d8` 與此 commit）。
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/add-scoreboard-recording
```

## 注意事項

- 本 change 只動前端與 Playwright 設定（見 proposal Impact），**不碰後端與核心**，無 migration。
- 單檔測試（免鎖）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（**`--run` 前不可加 `--`**；不要用 `pnpm --dir <root> --filter ./<ws>`，cwd 不在 root 時會 "No projects matched" 且 exit 0）。
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款）；以 exit code 為準，編輯器診斷不可信。
- **Stop hook 會擋主 worktree 的 tsc 紅燈**：本 change 的 RED 多為 import 尚不存在的模組，屬型別錯誤。RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成，不得停在 RED 狀態結束 session。
- 重負載（E2E、eslint 全套、全套 vitest、build）一律雙鎖：先 `/tmp/lock-fast.sh nextjspickball "<說明>"` → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py。
- E2E 前後 MUST 用 `lsof -i :3005 -i :8787` ＋ `ps aux | grep -E "next-server|wrangler|workerd|playwright" | grep -v grep` 清殘留，只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，禁止 `pkill -f`。
- 錄影 E2E 只在 `--project=recording` 執行（Chromium 假攝影機）；不需要 `.dev.vars` 的測試帳號。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
- 合併前全瀏覽器 gate：`/tmp/cgate2.sh` 已不存在，由 coordinator 自備腳本依序跑七個 project；擷取摘要時輸出加 `NO_COLOR=1`，否則 ANSI 碼會吃掉 chromium 的摘要行。
- iPhone 真機驗證由使用者執行（tasks §8），不阻擋合併。
