# Environment: guide-sign-in-from-in-app-browser

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。

## Branch

- **Branch name**: `change/guide-sign-in-from-in-app-browser`
- **Base branch**: `change/add-player-recap-card`（前置 change 依序合併進 `pre-develop`）

## Setup commands

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/guide-sign-in-from-in-app-browser change/add-player-recap-card
```

## Verification

- **Baseline tests**: 前端 426 檔／2228（前置 change 的預期值，由其驗收核對）、後端 34／271、核心 17／53
- **Initial commit hash**: `3288c715`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**：前端 ＋2 檔／＋15（辨識的 1 個 it 以 11 種字串各跑一次）；`--list` ＋1 檔

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch pre-develop
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/guide-sign-in-from-in-app-browser
```

## 注意事項

- 型別以 `tsc --noEmit` 的 exit code 為準。只停止自己啟動的程序，禁止 `pkill -f`。
- 禁止任何遠端 Cloudflare 操作；本 change 不碰資料庫，也不新增相依。
