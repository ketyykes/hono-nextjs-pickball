<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: i18n-site-shell

> **本專案不使用 git worktree**（沿用 2026-09-03 使用者指示，runbook「執行模式」）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行；整批完成前不 push）。

## Branch

- **Branch name**: `change/i18n-site-shell`
- **Base branch**: `main`

> 分支由 coordinator 於 artifact commit 進 `main` 之後建立並切換（propose 時 `main` HEAD 為 `9b992d7`「docs: runbook 記錄 L1 完成」，盤點基準同此 commit）；leader 啟動時不要重建。
> propose 時 `openspec/changes/` 下另有 `core-error-codes`（L3）同時產出 artifact；兩者重疊的檔案見 design Risks；coordinator 2026-12-05 裁定 **L2 先合併**，L3 以 L2 合併後的 `main` 為底。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks §1.1）：

```bash
lsof -i :3005 -i :8787                                                     # 殘留 dev server：只 kill 路徑含 Desktop/project/nextjs-pickball 的 PID
ps aux | grep -E "next-server|wrangler|workerd|playwright" | grep -v grep
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/i18n-site-shell main   # coordinator 執行一次
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain   # 除其他 change 的未追蹤目錄外必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/i18n-site-shell
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
/tmp/lock-fast.sh nextjspickball "i18n-site-shell baseline"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**：待 tasks 1.1 實測回填。參考值（runbook「`main` 品質基線」，L1 合併後）：前端 151 檔／1294 測試、後端 28／238、核心 10／31 全綠；lint 0 errors／3 warnings；`playwright test --list` 940（五個瀏覽器 project 各 173、`user-data` 49、`recording` 9、`i18n` 17）。
  build 路由表（L1）：`/[locale]` 與其下 `login`、`matchmaker`（含 data／history／players／stats）、`quiz`、`tour` 兩語系皆 ●；ƒ 為 `/[locale]/health`、`/[locale]/scoreboard`、`/_not-found`、`/api/[[...route]]`、`Proxy (Middleware)`。
- **Baseline 實測（tasks 1.1，2026-12-05，leader，`change/i18n-site-shell`＝`main`＠`38f5256`，雙鎖）**：
  - `pnpm install` 後 `git status --porcelain` 為空（lockfile 零變動）
  - `pnpm test`：前端 **151 檔／1294 測試**、後端 **28／238**、核心 **10／31**，全綠，與 runbook 基線相同。
    第一次執行有 3 個 timeout 失敗（`TocBar`、`useRemoteRosterStore`、`useRemoteRoundStore`，記錄時間約 900 秒，另有 2 個 forks worker 啟動逾時）：執行期間系統負載因 `mds_stores` 等非本 repo 程序升至 15，屬機器停頓；未改任何檔案，雙鎖下重跑即全綠（以重跑為基線）
  - typecheck 三段（`pnpm -r exec tsc --noEmit`、`--filter ./hono-pickball typecheck`、`--filter ./packages/pickball-core typecheck`）皆 exit 0
  - `pnpm lint`：0 errors／3 warnings
  - `playwright test --list`：940（chromium、firefox、webkit、mobile-chrome、mobile-safari 各 173，`user-data` 49，`recording` 9，`i18n` 17）
  - 清 `.next` 後 `pnpm build` exit 0，路由表與 L1 相同：● `/[locale]`、`login`、`matchmaker`（含 data／history／players／stats）、`quiz`、`tour`；ƒ `/_not-found`、`/[locale]/health`、`/[locale]/scoreboard`、`/api/[[...route]]`、`Proxy (Middleware)`；build 後 `git status --porcelain` 為空
  - C14 HTML gzip 基線（`gzip -9 -c .next/server/app/<檔> | wc -c`）：`zh-TW.html` 21341、`en.html` 21440、`zh-TW/matchmaker.html` 4157、`en/matchmaker.html` 4147（參考：`zh-TW/login.html` 3631、`en/login.html` 3571）
- **Initial commit hash**：`38f5256`（分支建立時的 `main`，含 propose commit `b9a79d2`；propose 時盤點基準為 `9b992d7`）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/i18n-site-shell
```

## 注意事項

- 本 change 只動前端（見 proposal Impact），**不碰後端與核心**，無 migration，**不新增任何相依**。
- **E2E 只寫不跑**：實作期間只允許 `playwright test --list`；E2E 在 tasks 8.9 由 coordinator 首次執行。因此實作期間不需要啟動 dev server。
- **`.next` 清除**：每次 build／preview／全瀏覽器 gate 前，先停 dev server 再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
- 單檔測試（免鎖）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（**`--run` 前不可加 `--`**；不要用 `pnpm --dir <root> --filter ./<ws>`）。
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款）；以 exit code 為準，編輯器診斷不可信。
- **Stop hook 會擋主 worktree 的 tsc 紅燈**：新模組或新匯出的 RED 屬型別錯誤，RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成。
- 重負載（eslint 全套、全套 vitest、build、preview）一律雙鎖：`/tmp/lock-fast.sh nextjspickball "<說明>"` → `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。
- Next 16 每次 dev／build 會印 `middleware` 棄用警告，為 L1 D1 ② 的預期代價，不需處理。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
