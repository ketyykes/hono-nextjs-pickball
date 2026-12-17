<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: add-recording-score-overlay

> **本專案不使用 git worktree**（使用者硬規則，見 `docs/followup-runbook-f1-f4.md`「沿用的使用者硬規則」第 5 條）。schema 的 worktree 欄位在此宣告**主 repo 路徑**；apply Step 0 的 cwd 檢查以下方 `Worktree path` 為準。
> SHALL NOT `git worktree add`、SHALL NOT 自行切換分支、SHALL NOT `git merge`、SHALL NOT `git push`（合併由 coordinator 於驗收後執行）。

## Branch

- **Branch name**: `change/add-recording-score-overlay`
- **Base branch**: `main`

> 由 coordinator 從當時的 `main` 建立本分支並切換；leader 啟動時不要重建。propose 時 `main` HEAD 為 `8cbb422841074b39cd63144e65b5fd1b7ac31791`；2026-12-17 以 `9a152761a419332191175dc6dda58a59433b24d6`（P0～P7 全部合併後）重新對齊，design「Context」表所列檔案在兩者之間零差異，apply 1.2 仍以分支起點重新核對。

## Setup commands

coordinator 建立分支，其後由 leader 在主 repo 執行（tasks 1.1）：

```bash
lsof -i :3005 -i :8787                                                      # 殘留 dev server：只 kill 路徑含 Desktop/project/nextjs-pickball 的 PID
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain    # 必須為空
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch --show-current # 必須為 change/add-recording-score-overlay
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
ls /tmp/lock-fast.sh /tmp/heavy-lock.sh                                     # 兩者都要存在，見「注意事項」
/tmp/lock-fast.sh nextjspickball "add-recording-score-overlay baseline"
uptime                                                                      # load < 20 才繼續
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**（2026-12-17 更新，`main@9a152761`；`pnpm test` 的測試數與 lint **引用** `session-ops-runbook-p1-p7.md` P7 的紀錄（Linux 容器），本機未重跑，只核對三組測試檔數相符；其餘為本機實測；apply 1.1 以雙鎖重新實測並回填）：
  - `pnpm test`：前端 **295 檔／1743 測試**、後端 **34／271**、核心 **17／53**（引用）
  - 前端 lint：**0 errors／2 warnings**（引用）
  - `playwright test --list`：**1209 tests in 64 files**，其中 `recording` project **12 tests in 4 files**（實測）
  - `DO_NOT_TRACK=1 openspec validate --specs --strict`：**0 ERROR／150 WARNING**（實測）
  - 根目錄 `pnpm -r exec tsc --noEmit`：exit 0（實測）
- **propose 時實測**：
  - `DO_NOT_TRACK=1 openspec validate add-recording-score-overlay`：valid；`--strict` 因 MODIFIED「相機預覽懸浮框」本文超過 500 字而有 1 個 WARNING、exit 1，屬主 spec 既有的過長本文（見 design「沿用的 spec 警告」）。原記載「`--strict` valid」與 2026-12-17 以 openspec 2.3.0 的實測不符，已更正
  - 七條 ADDED Requirement 本文長度：「影片顯示比分開關與偏好」413、「比分條的內容」397、「比分條的版面」449、「影片顯示比分的合成與錄製」437、「合成畫格的尺寸與重畫節奏」320、「無法合成時退回原始畫面」244、「影片顯示比分的英文語系呈現」392（皆 ≤ 500）
  - MODIFIED「相機預覽懸浮框」：以 python 從主 spec 整段複製（76 行）後只替換一句；區塊尾端無 `---`
  - ADDED 的 Requirement 與 34 個 Scenario 標題和主 spec 既有標題無逐字重複；delta 內無重複標題
  - spike（`/tmp/pickball-burnin-spike/`，不在 repo、重開機會消失）：Chromium 148 假攝影機與 Playwright WebKit 26.4 模擬攝影機皆錄出含比分條的 mp4（H.264＋AAC、1280×720、約 30fps），video／canvas 掛或不掛進 DOM 皆可
- **完成後預期值**（相對於 1.1 的實測值，供 §7 對照）：前端 **＋3 檔／＋30 個 it**（§2 14、§3 7、§4 4、§5 5），後端與核心不變——以上述基線為準即 **298 檔／1773 測試**；`--list` **＋4**（皆在 `recording` project），即 **1213 tests in 64 files**、`recording` 16；lint errors／warnings 不變；封存後 spec 警告數不多於 150。
- **Initial commit hash**: 待 apply 1.1 回填（2026-12-17 對齊時 `main` 為 `9a152761a419332191175dc6dda58a59433b24d6`）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）

## Teardown

合併回 `main` 並經 coordinator 獨立驗證、archive 後，由 coordinator 執行（apply 完成時**不要**執行）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch main
rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/add-recording-score-overlay
```

## 注意事項

- **無新相依、無資料庫 migration、無資料形狀變更**；只改前端，`hono-pickball/**`、`packages/pickball-core/**`、`nextjs-pickball/i18n/**`、`nextjs-pickball/playwright.config.ts` 零修改；不新增 `hooks/` 下的檔案；新增一個 localStorage 偏好 key 與 `recording.overlay` 的五個翻譯 key；改動限 proposal Impact 與 design「既有測試檔變動清單」所列檔案。
- 型別：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`（Stop hook 同款）不含 `packages/pickball-core/test/**` 與 `hono-pickball/test/**`，另跑 `pnpm --dir …/packages/pickball-core typecheck` 與 `pnpm --dir …/hono-pickball typecheck`。以 exit code 為準，編輯器診斷不可信。
- 本 change 在主 repo（非 linked worktree）進行，Stop hook 對主 worktree 的 tsc 失敗會擋下：**每個 commit 都必須 tsc exit 0**（design D10 的骨架寫法就是為此）。
- 重負載（全套 eslint、全套 vitest、build、dev server）一律雙鎖：`/tmp/lock-fast.sh nextjspickball "<說明>"` → `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。單檔或單目錄 vitest 不需鎖。
- **鎖腳本在暫存目錄**：propose 時（2026-12-09）`/tmp/heavy-lock.sh` 與 `/tmp/lock-fast.sh` 皆存在；**2026-12-17 已不存在**，apply 前須先重建。1.1 發現任一腳本不存在時停下回報 coordinator，不得略過雙鎖直接跑重負載。
- **實作期間不執行 E2E**（使用者指示）：只做 `playwright test --list`；E2E 由 coordinator 在合併前一次跑。本 change 的例外層（`overlay-compositor.ts`）只有 E2E 能驗收，gate 時先單獨跑 `--project=recording`。
- 清 process 只 kill 路徑含本 repo 的 PID（必要時以 `lsof -a -p <pid> -d cwd -Fn` 比對 cwd），**禁止 `pkill -f`**。
- **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。後端測試在受限沙箱噴 `listen EPERM 127.0.0.1` 屬環境限制，放行後重跑。
- build／preview 前先停 dev server 並 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`；dev server 若改動 `next-env.d.ts`，結束後以 `git -C <repo> checkout -- nextjs-pickball/next-env.d.ts` 還原。
- apply 期間任何角色**不得執行 `openspec archive`**；封存由 coordinator 在合併後執行。
- commit 訊息不加任何 footer（不加 Claude-Session、Generated、Co-Authored-By）。
