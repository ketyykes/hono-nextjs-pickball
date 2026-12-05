<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: i18n-matchmaker-data

> **本專案不使用 git worktree**（沿用 2026-09-03 使用者指示，runbook「執行模式」）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行；整批完成前不 push，D3）。

## Branch

- **Branch name**: `change/i18n-matchmaker-data`
- **Base branch**: `main`

> 分支由 coordinator 於 artifact commit 進 `main`、且 L4（`i18n-scoreboard`）與 L5（`i18n-matchmaker-play`）皆已合併封存並刪分支之後建立並切換；leader 啟動時不要重建。
> propose 時 `main` HEAD 為 `56dcc98`「docs: runbook 記錄 L3 完成與交接事項」，design 盤點基準同此 commit；apply 時的實際起點記於下方 Verification。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks §1.1）：

```bash
lsof -i :3005 -i :8787                                                     # 殘留 dev server：只 kill 路徑含 Desktop/project/nextjs-pickball 的 PID
ps aux | grep -E "next-server|wrangler|workerd|playwright" | grep -v grep
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/i18n-matchmaker-data main   # coordinator 執行一次
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain   # 除本 change artifact 外必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/i18n-matchmaker-data
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next  # 切換分支後清 Turbopack 快取
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
/tmp/lock-fast.sh nextjspickball "i18n-matchmaker-data baseline"
uptime                                                                      # load < 20 才繼續
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**（tasks 1.1，2026-12-05，leader；`main@a2408ea`）：
  - `pnpm install` 後 lockfile 與工作樹零變動。
  - `pnpm test`（雙鎖）：前端 194 檔／1395 測試、後端 29／240、核心 13／36，全綠。
  - 型別：`pnpm -r exec tsc --noEmit`、`hono-pickball typecheck`、`pickball-core typecheck` 皆 exit 0。
  - lint：0 errors／3 warnings。
  - `playwright test --list`：總數 964（chromium／firefox／webkit／mobile-chrome／mobile-safari 各 173、user-data 49、recording 11、i18n 39）；`matchmaker-data-transfer.spec.ts`＋`user-data/roster-sync.spec.ts` 共 87。
  - build（清 `.next` 後雙鎖）：前端路由表 `ƒ /_not-found`、`● /[locale]`、`ƒ /[locale]/health`、`● /[locale]/login`、`● /[locale]/matchmaker`（含 `data`、`history`、`players`、`stats`）、`● /[locale]/quiz`、`ƒ /[locale]/scoreboard`、`● /[locale]/tour`、`ƒ /api/[[...route]]`、`ƒ Proxy (Middleware)`；後端 dry-run 成功。
  - payload 基線（`next start`，HTML gzip 位元組）：`/matchmaker` 8354、`/en/matchmaker` 7748、`/matchmaker/data` 9159、`/en/matchmaker/data` 8803、`/matchmaker/history` 8271、`/en/matchmaker/history` 7743。
  - 註：lint、build、payload 因重負載鎖被其他專案長時間占用，改在 `git archive a2408ea` 的 `/tmp` 副本（`node_modules` 以 `cp -RP` 複製、`@pickball/core` realpath 在副本內）執行，程式碼與分支起點相同；同時間 A 組已在主 repo 開工，故不在主 repo 量。
- **Initial commit hash**：`a2408ea`（`main`；含 L4 合併 `3446e89`／封存 `eb7990d`、L5 合併 `0473c9f`／封存 `9779fa0`）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/i18n-matchmaker-data
```

## 注意事項

- 本 change 主要在前端；核心只有 `transfer-types.ts` 一個函式的 refactor；後端不改。**無新相依、無 migration、不新增路由檔**。
- 單檔測試（免鎖；**`--run` 前不可加 `--`**；不要用 `pnpm --dir <root> --filter ./<ws>`）：
  - 前端：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`
  - 核心：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core test --run test/<路徑>`
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款）**不含**核心的 `test/` 型別，另跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core typecheck`；以 exit code 為準，編輯器診斷不可信。
- **Stop hook 會擋主 worktree 的 tsc 紅燈**：新測試檔匯入尚不存在的符號時 RED 屬型別錯誤，RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成。
- 重負載（全套 eslint、全套 vitest、build）一律雙鎖：`/tmp/lock-fast.sh nextjspickball "<說明>"` → `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。`/tmp` 重開機會清空，`/tmp/lock-fast.sh` 不存在時依 runbook「執行模式」重建。
- **實作期間不執行 E2E**（使用者 2026-12-05 指示）：新寫的 `tests/e2e/i18n/matchmaker-data.spec.ts` 與改 import 的兩個既有 E2E 只做 tsc 與 `playwright test --list`；執行由 coordinator 在合併前全瀏覽器 gate 一次跑（英文 E2E 在 `--project=i18n`）。
- 每次 build 前先停 dev server 再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
- Next 16 每次 dev／build 會印 `middleware` 棄用警告，為 D1 ② 的預期代價，不需處理。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
