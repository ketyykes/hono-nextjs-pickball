<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: core-error-codes

> **本專案不使用 git worktree**（沿用 2026-09-03 使用者指示，runbook「執行模式」）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行；整批完成前不 push，D3）。

## Branch

- **Branch name**: `change/core-error-codes`
- **Base branch**: `main`

> 分支由 coordinator 於 artifact commit 進 `main`、且前一棒 L2 `i18n-site-shell` 合併封存並刪分支之後建立並切換（coordinator 2026-12-05 裁定 L2 先、本棒後）；leader 啟動時不要重建。
> propose 時 `main` HEAD 為 `9b992d7`「docs: runbook 記錄 L1 完成」，盤點基準同此 commit。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks §1.1）：

```bash
lsof -i :3005 -i :8787                                                     # 殘留 dev server：只 kill 路徑含 Desktop/project/nextjs-pickball 的 PID
ps aux | grep -E "next-server|wrangler|workerd|playwright" | grep -v grep
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/core-error-codes main   # coordinator 執行一次
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain   # 必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/core-error-codes
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next  # 切換分支後清 Turbopack 快取
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
/tmp/lock-fast.sh nextjspickball "core-error-codes baseline"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**（tasks 1.1，2026-12-05 於 `main@b125f60`＝分支起點實測，雙鎖下執行）：
  - `pnpm test`：前端 161 檔／1313 測試、後端 28 檔／238 測試、核心 10 檔／31 測試，全綠（後端未遇 `listen EPERM`）
  - `pnpm -r exec tsc --noEmit`、`hono-pickball typecheck`、`pickball-core typecheck` 皆 exit 0
  - `nextjs-pickball lint`：0 errors／3 warnings
  - `playwright test --list`：947 tests（chromium／firefox／webkit／mobile-chrome／mobile-safari 各 173、user-data 49、recording 9、i18n 24）
  - 清 `.next` 後 `pnpm build` exit 0：前端路由表 ● `/[locale]`、`/[locale]/login`、`/[locale]/matchmaker`（含 data／history／players／stats）、`/[locale]/quiz`、`/[locale]/tour` 皆兩語系；ƒ `/_not-found`、`/[locale]/health`、`/[locale]/scoreboard`、`/api/[[...route]]`、Proxy (Middleware)；後端 `wrangler deploy --dry-run` 成功（gzip 409.70 KiB）
  - `pnpm install` 後 lockfile 零變動
- **Initial commit hash**：`b125f60`（分支建立時的 `main` HEAD，含 L2 合併 `487d4fb` 與封存 `b94c575`）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/core-error-codes
```

## 注意事項

- 本 change 跨三個 workspace（核心、後端、前端，見 proposal Impact），**無新相依、無 migration、不新增路由檔**。
- 單檔測試（免鎖；**`--run` 前不可加 `--`**；不要用 `pnpm --dir <root> --filter ./<ws>`）：
  - 核心：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core test --run test/<路徑>`
  - 後端：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball test --run test/<檔>`（沙箱噴 `listen EPERM 127.0.0.1` 是 miniflare 被擋，不是設定錯誤，放行後重跑）
  - 前端：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款）**不含**後端與核心的 `test/` 型別，另跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball typecheck` 與 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core typecheck`；以 exit code 為準，編輯器診斷不可信。
- **Stop hook 會擋主 worktree 的 tsc 紅燈**：新測試檔匯入尚不存在的符號時 RED 屬型別錯誤，RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成。
- 重負載（全套 eslint、全套 vitest、build）一律雙鎖：`/tmp/lock-fast.sh nextjspickball "<說明>"` → `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。`/tmp` 重開機會清空，`/tmp/lock-fast.sh` 不存在時依 runbook「執行模式」重建。
- **實作期間不執行 E2E**（使用者 2026-12-05 指示）：新寫的 `tests/e2e/i18n/core-errors.spec.ts` 只做 tsc 與 `playwright test --list`；執行由 coordinator 在合併前全瀏覽器 gate 一次跑（英文 E2E 在 `--project=i18n`）。
- 每次 build 前先停 dev server 再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
- Next 16 每次 dev／build 會印 `middleware` 棄用警告，為 D1 ② 的預期代價，不需處理。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
