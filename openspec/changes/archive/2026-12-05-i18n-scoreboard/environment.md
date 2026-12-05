<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: i18n-scoreboard

> **本 change 不使用 git worktree**（runbook「執行模式」：在主 repo 開分支、依序派工，不可並行）。
> 下方「Worktree path」填主 repo 路徑，apply 的 Step 0 以「cwd 為主 repo 且分支為 `change/i18n-scoreboard`」作為檢查條件。

## Branch

- **Branch name**: `change/i18n-scoreboard`
- **Base branch**: `main`（L3 `core-error-codes` 合併封存後；若 Wave 3 其他棒先合併，以當時的 `main` 為底）

## Setup commands

```bash
lsof -i :3005 -i :8787
ps aux | grep -E "next-server|wrangler|workerd|playwright" | grep -v grep
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/i18n-scoreboard main
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
```

`status --porcelain` 必須為空；殘留 process 只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID。`pnpm test` 依雙鎖執行（tasks.md 檔頭）。

## Verification

- **Baseline tests**（tasks 1.1，2026-12-05，雙鎖）：前端 166 檔／1326 測試、後端 29／240、核心 13／36 全綠；
  `pnpm -r exec tsc --noEmit`、`hono-pickball typecheck`、`pickball-core typecheck` 皆 exit 0；lint 0 errors／3 warnings；
  `playwright test --list` 949 tests（chromium／firefox／webkit／mobile-chrome／mobile-safari 各 173、user-data 49、recording 9、i18n 26）；
  清 `.next` 後 `pnpm build` exit 0：前端路由表 `ƒ /_not-found`、`● /[locale]`、`ƒ /[locale]/health`、`● /[locale]/login`、`● /[locale]/matchmaker`（含 data／history／players／stats）、`● /[locale]/quiz`、`ƒ /[locale]/scoreboard`、`● /[locale]/tour`、`ƒ /api/[[...route]]`、`ƒ Proxy (Middleware)`；後端 `wrangler deploy --dry-run` 成功。`pnpm install` 後 lockfile 零變動
- **Initial commit hash**: `5e231c5`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`

## Teardown

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/i18n-scoreboard   # 合併封存後才刪
```
