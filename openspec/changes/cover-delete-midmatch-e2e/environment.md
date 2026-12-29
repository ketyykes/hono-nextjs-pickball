# Environment: cover-delete-midmatch-e2e

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。

## Branch

- **Branch name**: `change/cover-delete-midmatch-e2e`
- **Base branch**: `change/add-king-court-sign`

## Setup commands

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/cover-delete-midmatch-e2e change/add-king-court-sign
```

## Verification

- **Baseline tests**: 以前一個 change 的 accept 結果為準
- **Initial commit hash**: `e881c659`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**：單元測試數不變；`--list` 在瀏覽器 project 各 ＋1 test（共五個 project）

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch pre-develop
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/cover-delete-midmatch-e2e
```

## 注意事項

- 型別以 `tsc --noEmit` 的 exit code 為準。只停止自己啟動的程序，禁止 `pkill -f`。
- 禁止任何遠端 Cloudflare 操作；本 change 不碰資料庫，也不新增相依。
