# Environment: explain-separate-home-screen-data

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。

## Branch

- **Branch name**: `change/explain-separate-home-screen-data`
- **Base branch**: `change/return-to-matchmaker-after-sign-in`（前置 change 依序合併進 `pre-develop`）

## Setup commands

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/explain-separate-home-screen-data change/return-to-matchmaker-after-sign-in
```

## Verification

- **Baseline tests**: 前端 440 檔／2274、後端 34／272、核心 17／53
- **Initial commit hash**: `d35d426b`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**：前端 ＋1 檔／＋3 it；`--list` ＋1 檔

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch pre-develop
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/explain-separate-home-screen-data
```

## 注意事項

- 型別以 `tsc --noEmit` 的 exit code 為準。只停止自己啟動的程序，禁止 `pkill -f`。
- 禁止任何遠端 Cloudflare 操作；本 change 不碰資料庫，也不新增相依。
