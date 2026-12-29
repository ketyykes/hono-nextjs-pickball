# Environment: add-rule-changes-page

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。

## Branch

- **Branch name**: `change/add-rule-changes-page`
- **Base branch**: `change/suggest-pause-before-delete`

## Setup commands

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/add-rule-changes-page change/suggest-pause-before-delete
```

## Verification

- **Baseline tests**: 前端以前一個 change 的 accept 結果為準
- **Initial commit hash**: `4f9328a0`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**：前端 ＋1 檔 ＋3 it（另有逐頁的既有測試增加）；`--list` ＋3 test

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch pre-develop
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/add-rule-changes-page
```

## 注意事項

- 型別以 `tsc --noEmit` 的 exit code 為準。只停止自己啟動的程序，禁止 `pkill -f`。
- 禁止任何遠端 Cloudflare 操作；本 change 不碰資料庫，也不新增相依。
