# Environment: add-live-board-venue-display

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。`Worktree path` 填主 repo 路徑。

## Branch

- **Branch name**: `change/add-live-board-venue-display`
- **Base branch**: `change/fix-tour-short-landscape-clipping`（依序相疊）

## Setup commands

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/add-live-board-venue-display change/fix-tour-short-landscape-clipping
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit
```

## Verification

- **Baseline tests**: 前端單元測試 407 檔／2162 it、後端 34／271、核心套件 17／53；E2E `--list` 1417 個／90 檔
- **Initial commit hash**: `93beca74`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**：前端單元測試 ＋2 檔／＋5 it；`--list` ＋1 檔／＋2

## Teardown

合併進 `pre-develop` 並封存後：`git switch pre-develop` 與 `git branch -d change/add-live-board-venue-display`。

## 注意事項

- 只停止自己啟動的程序；禁止任何遠端 Cloudflare 操作；不新增相依。
