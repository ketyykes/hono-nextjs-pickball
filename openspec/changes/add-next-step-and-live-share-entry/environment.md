# Environment: add-next-step-and-live-share-entry

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。schema 的 `Worktree path` 在此填主 repo 路徑，apply Step 0 的 cwd 檢查以它為準。
> 分支由 coordinator 建立與切換；其他角色不切分支、不 merge、不 push、不 stash、不 reset。

## Branch

- **Branch name**: `change/add-next-step-and-live-share-entry`
- **Base branch**: `pre-develop`

## Setup commands

起點條件（撰寫提案時尚未滿足）：

- `trim-font-css-and-cache-static-assets`、`improve-quiz-answer-feedback-a11y`、`show-hero-before-hydration` 已合併進 `pre-develop` 並封存。
- E2E 沒有佔用工作樹；Playwright 1.66 升級與 `tests/e2e/helpers/browser-noise.ts` 已合併。
- 未追蹤項目只允許 `openspec/changes/` 下的本 change 與尚未開工的其他 change。

由 coordinator 執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/add-next-step-and-live-share-entry pre-develop
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install --frozen-lockfile
/tmp/heavy-lock.sh acquire nextjspickball "add-next-step-and-live-share-entry baseline"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball lint
/tmp/heavy-lock.sh release nextjspickball
```

## 重負載指令

驗收階段的全套單元測試與全套 lint 沿用上方指令；build 與 preview 如下。每段都先取得鎖，成功或失敗都要 release；`gate.sh` 自行管理鎖，執行前不得先持有。

```bash
# tasks 9.4：build
/tmp/heavy-lock.sh acquire nextjspickball "add-next-step-and-live-share-entry build"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball --filter ./nextjs-pickball build
/tmp/heavy-lock.sh release nextjspickball

# tasks 9.8：preview 拆成兩段，目視期間不佔用鎖
/tmp/heavy-lock.sh acquire nextjspickball "add-next-step-and-live-share-entry preview build"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec opennextjs-cloudflare build
/tmp/heavy-lock.sh release nextjspickball
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec opennextjs-cloudflare preview
```

## Verification

- **Baseline tests**: 前端 308 檔／1805（疊在 change/self-host-fonts 上，由其驗收實跑核對）；lint 0 errors／2 warnings；`--list` 1249 tests／66 files；`validate --specs --strict` 0 ERROR／150 WARNING
- **Initial commit hash**: `c709d428`（`change/self-host-fonts`；前置 change 依序合併進 `pre-develop`，比對範圍在合併前用 `git diff change/self-host-fonts...HEAD`）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**（相對 1.2）：前端單元測試 ＋6 檔／＋20 it；`--list` ＋2 檔／＋12；lint 與 spec 警告不增加

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch pre-develop
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/add-next-step-and-live-share-entry
```

## 注意事項

- 型別以 `pnpm -r exec tsc --noEmit` 的 exit code 為準，編輯器診斷不可信。
- build、preview、E2E 前先確認 :3005／:8787 沒有 listener，並清 `nextjs-pickball/.next`；只停止自己啟動的程序，禁止 `pkill -f`。
- 禁止任何遠端 Cloudflare 操作；本 change 不碰資料庫，也不新增相依。
