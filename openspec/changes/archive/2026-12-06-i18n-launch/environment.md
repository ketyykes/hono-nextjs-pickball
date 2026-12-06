<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: i18n-launch

> **本專案不使用 git worktree**（沿用 2026-09-03 使用者指示，runbook「執行模式」）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行；整批完成前不 push，D3）。

## Branch

- **Branch name**: `change/i18n-launch`
- **Base branch**: `main`

> 分支由 coordinator 於本 change artifact commit 進 `main`、且 L4～L8（`i18n-scoreboard`、`i18n-matchmaker-play`、`i18n-matchmaker-data`、`i18n-guide-tour`、`i18n-quiz`）**全部合併封存並刪分支之後**建立並切換；leader 啟動時不要重建。
> propose 時 `main` HEAD 為 `56dcc98`「docs: runbook 記錄 L3 完成與交接事項」；盤點以 tasks §1.2 對齊時的 `main` 為準。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks §1.1）：

```bash
lsof -i :3005 -i :8787                                                     # 殘留 dev server：只 kill 路徑含 Desktop/project/nextjs-pickball 的 PID
ps aux | grep -E "next-server|wrangler|workerd|playwright" | grep -v grep
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/i18n-launch main   # coordinator 執行一次
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain   # 必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/i18n-launch
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next  # 切換分支後清 Turbopack 快取
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
/tmp/lock-fast.sh nextjspickball "i18n-launch baseline"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**（tasks 1.1，2026-12-06，`change/i18n-launch@384227cc` 起跑；產品程式碼與 `main@8dd5d1ce` 相同）：
  - `pnpm test`（雙鎖）：前端 245 檔／1510 tests、後端 29 檔／240 tests、核心 13 檔／36 tests，全綠
  - 三段型別檢查：`pnpm -r exec tsc --noEmit`、`hono-pickball typecheck`、`pickball-core typecheck` 皆 exit 0
  - `nextjs-pickball lint`（雙鎖）：0 errors、3 warnings（既有的 `_arg` 未使用等）
  - `playwright test --list`：986 tests／44 files；chromium、firefox、webkit、mobile-chrome、mobile-safari 各 173，i18n 61，user-data 49，recording 11
  - `pnpm install` 後 lockfile 零變動、工作樹乾淨
  - 清 `.next` 後 `pnpm build`（雙鎖）exit 0，前端路由表：`ƒ /_not-found`、`● /[locale]`、`ƒ /[locale]/health`、`● /[locale]/login`、`● /[locale]/matchmaker`、`● /[locale]/matchmaker/{data,history,players,stats}`、`● /[locale]/quiz`、`ƒ /[locale]/scoreboard`、`● /[locale]/tour`、`ƒ /api/[[...route]]`、`ƒ Proxy (Middleware)`
- **Initial commit hash**：`8dd5d1ce`（`main` HEAD；含 L4～L8 五棒與 R1 的合併與封存 commit）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/i18n-launch
```

## 注意事項

- 本 change 只動前端 workspace 與文件（見 proposal Impact），**無新相依、無 migration、不新增路由檔**；後端與核心套件零變動。
- 單檔測試（免鎖；**`--run` 前不可加 `--`**；不要用 `pnpm --dir <root> --filter ./<ws>`）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款）；另跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball typecheck` 與 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core typecheck` 作為基線；以 exit code 為準，編輯器診斷不可信。
- **Stop hook 會擋主 worktree 的 tsc 紅燈**：新測試檔匯入尚不存在的模組時 RED 屬型別錯誤，RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成。
- 重負載（全套 eslint、全套 vitest、build）一律雙鎖：`/tmp/lock-fast.sh nextjspickball "<說明>"` → `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。`/tmp` 重開機會清空，`/tmp/lock-fast.sh` 不存在時依 runbook「執行模式」重建。
- **實作期間不執行 E2E**（使用者 2026-12-05 指示）：新寫的 6 個 E2E spec 只做 tsc 與 `playwright test --list`；執行由 coordinator 在合併前全瀏覽器 gate 一次跑（tasks §11）。
- 每次 build 前先停 dev server 再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。preview（tasks 11.4）用 `--port 8790`，避免與後端 :8787 衝突。
- Next 16 每次 dev／build 會印 `middleware` 棄用警告，為 D1 ② 的預期代價，不需處理。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
