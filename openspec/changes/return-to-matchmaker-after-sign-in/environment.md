# Environment: return-to-matchmaker-after-sign-in

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。

## Branch

- **Branch name**: `change/return-to-matchmaker-after-sign-in`
- **Base branch**: `change/add-home-screen-icon`（前置 change 依序合併進 `pre-develop`）

## Setup commands

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/return-to-matchmaker-after-sign-in change/add-home-screen-icon
```

## Verification

- **Baseline tests**: 前端 437 檔／2268、後端 34／271、核心 17／53
- **Initial commit hash**: `d5b3a60c`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**：前端 ＋3 檔／＋6 it、後端 ＋1 it；`--list` ＋1 檔

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch pre-develop
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/return-to-matchmaker-after-sign-in
```

## 注意事項

- 型別以 `tsc --noEmit` 的 exit code 為準。只停止自己啟動的程序，禁止 `pkill -f`。
- 禁止任何遠端 Cloudflare 操作；本 change 不新增相依。
