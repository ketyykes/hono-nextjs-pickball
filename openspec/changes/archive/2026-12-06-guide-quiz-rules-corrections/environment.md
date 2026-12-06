<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: guide-quiz-rules-corrections

> **本專案不使用 git worktree**（沿用 2026-09-03 使用者指示，runbook「執行模式」）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行；整批完成前不 push，D3）。

## Branch

- **Branch name**: `change/guide-quiz-rules-corrections`
- **Base branch**: `main`

> 分支由 coordinator 於本 change 的 artifact commit 進 `main` 之後建立並切換（L8 `i18n-quiz` 已合併 `fae43705`、封存 `730cda74`）；leader 啟動時不要重建。
> propose 時 `main` HEAD 為 `0667e797`「docs: i18n runbook 記錄 L8 完成，新增使用者追加的內容勘誤 change R1」，design「查證依據」的「現有原文」與既有測試盤點皆以此 commit 為準（apply §1.2 以分支起點重新核對）。
> `openspec/changes/` 下另有已 propose、尚未 apply 的 `i18n-launch`（L9），排在本 change 之後；兩者沒有重疊的檔案或 Requirement。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks §1.1）：

```bash
lsof -i :3005 -i :8787                                                     # 殘留 dev server：只 kill 路徑含 Desktop/project/nextjs-pickball 的 PID
ps aux | grep -E "next-server|wrangler|workerd|playwright" | grep -v grep
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/guide-quiz-rules-corrections main   # coordinator 執行一次
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain   # 必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/guide-quiz-rules-corrections
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next  # 切換分支後清 Turbopack 快取
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
/tmp/lock-fast.sh nextjspickball "guide-quiz-rules-corrections baseline"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**（apply tasks 1.1，2026-12-06 於分支起點 `a9d63c3b` 實測）：
  - `pnpm install`：Done，`git status --porcelain` 為空（lockfile 零變動）
  - 雙鎖 `pnpm test`：前端 243 檔／1492 測試、後端 29／240、核心 13／36，全綠（exit 0）
  - `pnpm -r exec tsc --noEmit`：exit 0
  - 雙鎖 `pnpm --dir …/nextjs-pickball lint`：0 errors／3 warnings（exit 0）
  - `playwright test --list`：986 tests in 44 files；chromium、firefox、webkit、mobile-chrome、mobile-safari 各 173，user-data 49，recording 11，i18n 61
  - 清 `.next` 後雙鎖 `pnpm build`：exit 0；前端路由表：`ƒ /_not-found`、`● /[locale]`（/zh-TW、/en）、`ƒ /[locale]/health`、`● /[locale]/login`、`● /[locale]/matchmaker`、`● /[locale]/matchmaker/data`、`● /[locale]/matchmaker/history`、`● /[locale]/matchmaker/players`、`● /[locale]/matchmaker/stats`、`● /[locale]/quiz`（/zh-TW/quiz、/en/quiz）、`ƒ /[locale]/scoreboard`、`● /[locale]/tour`、`ƒ /api/[[...route]]`、`ƒ Proxy (Middleware)`；24 個靜態頁
  - propose 時參考值（runbook「`main` 品質基線」，L8 合併後於 `main@fae43705`、最終 HEAD `618defe9` 實測）：前端 243 檔／1492 測試、後端 29／240、核心 13／36；E2E 986 tests（i18n 61、recording 11）；tsc 三段 exit 0；lint 0 errors／3 warnings。以 1.1 實測為準
- **Initial commit hash**：`a9d63c3bfc9d77f2ac0b7a9e25702f677827aa25`（`main` HEAD＝分支起點，「docs(openspec): R1 提案依第 2 輪審查修正」）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/guide-quiz-rules-corrections
```

## 注意事項

- 本 change 只動前端 workspace 的靜態內容（題庫、翻譯檔的 `guide` namespace、`brands` 的一個欄位）與一個中文快照（見 proposal Impact），**無新相依、無 migration、不新增路由檔、不新增 E2E**；後端與核心套件不改。
- 單檔測試（免鎖；**`--run` 前不可加 `--`**；不要用 `pnpm --dir <root> --filter ./<ws>`；路徑含 `[locale]` 時加雙引號）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`
- 快照更新（只在 tasks 3.2）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run "app/[locale]/page.zh-text.test.tsx" -u`
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款），以 exit code 為準，編輯器診斷不可信。
- 新測試只以值匯入既有模組，RED 不會造成型別錯誤；仍依 runbook R10，RED 與對應 GREEN 在同一個 subagent 任務內連續完成。
- 重負載（全套 eslint、全套 vitest、build）一律雙鎖：`/tmp/lock-fast.sh nextjspickball "<說明>"` → `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。`/tmp` 重開機會清空，`/tmp/lock-fast.sh` 不存在時依 runbook「執行模式」重建。
- **實作期間不執行 E2E**（使用者 2026-12-05 指示）：本 change 不新增 E2E；只做 `playwright test --list` 確認數量與基線相同；執行由 coordinator 在合併前全瀏覽器 gate 一次跑。
- 每次 build 前先停 dev server 再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
- Next 16 每次 dev／build 會印 `middleware` 棄用警告，為 D1 ② 的預期代價，不需處理。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。
