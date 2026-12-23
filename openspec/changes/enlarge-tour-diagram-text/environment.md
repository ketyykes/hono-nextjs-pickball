# Environment: enlarge-tour-diagram-text

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。

## Branch

- **Branch name**: `change/enlarge-tour-diagram-text`
- **Base branch**: `change/guide-sign-in-from-in-app-browser`（前置 change 依序合併進 `pre-develop`）

## Setup commands

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/enlarge-tour-diagram-text change/guide-sign-in-from-in-app-browser
```

## Verification

- **Baseline tests**: 前端 428 檔／2243（前置 change 的預期值，由其驗收核對）、後端 34／271、核心 17／53
- **Initial commit hash**: `5f1c62bc`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**：前端 ＋1 檔／＋2 it；E2E 數量不變

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch pre-develop
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/enlarge-tour-diagram-text
```

## 注意事項

- 型別以 `tsc --noEmit` 的 exit code 為準。只停止自己啟動的程序，禁止 `pkill -f`。
- 禁止任何遠端 Cloudflare 操作；本 change 不碰資料庫，也不新增相依。
