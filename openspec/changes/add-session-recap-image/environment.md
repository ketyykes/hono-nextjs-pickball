# Environment: add-session-recap-image

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。schema 的 `Worktree path` 在此填主 repo 路徑，apply Step 0 的 cwd 檢查以它為準。
> 分支由 coordinator 建立與切換；其他角色不切分支、不 merge、不 push、不 stash、不 reset。

## Branch

- **Branch name**: `change/add-session-recap-image`
- **Base branch**: `change/fix-contrast-and-dark-mode-leak`（前置 change 依序合併進 `pre-develop`；合併前比對範圍的起點為 `0559f367`）

## Setup commands

由 coordinator 執行。前面六個 change 都合併封存、工作樹乾淨後才開始（提案當下工作樹正被其他 change 使用）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/add-session-recap-image pre-develop
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
/tmp/heavy-lock.sh acquire nextjspickball "add-session-recap-image baseline"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball lint
/tmp/heavy-lock.sh release nextjspickball
```

## 重負載指令

驗收階段的全套單元測試與全套 lint 沿用上方指令；build 與 preview 如下。每段都先取得鎖，成功或失敗都要 release；`gate.sh` 自行管理鎖，執行前不得先持有。

```bash
# tasks 7.4：build
/tmp/heavy-lock.sh acquire nextjspickball "add-session-recap-image build"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball --filter ./nextjs-pickball build
/tmp/heavy-lock.sh release nextjspickball

# tasks 7.8：preview script 拆成兩段執行，目視期間不佔用鎖
/tmp/heavy-lock.sh acquire nextjspickball "add-session-recap-image preview build"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec opennextjs-cloudflare build
/tmp/heavy-lock.sh release nextjspickball
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec opennextjs-cloudflare preview
```

## Verification

- **Baseline tests**: 前端 339 檔／1921（前置 change 的累加值，由其驗收核對）、後端 34／271、核心 17／53；lint 0 errors／2 warnings；`--list` Total: 1312 tests in 72 files；`validate --specs --strict` 0 ERROR／147 WARNING
- **Initial commit hash**: `0559f367`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**（相對 1.1）：前端單元測試 ＋7 檔／＋24 it；`--list` ＋2 檔／＋11；lint 與 spec 警告不增加

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch pre-develop
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/add-session-recap-image
```

## 注意事項

- 型別以 `pnpm -r exec tsc --noEmit` 的 exit code 為準，編輯器診斷不可信。
- build、preview、E2E 前先確認 :3005／:8787 沒有 listener，並清 `nextjs-pickball/.next`；只停止自己啟動的程序，禁止 `pkill -f`。
- 禁止任何遠端 Cloudflare 操作；本 change 不碰資料庫，也不新增相依。
