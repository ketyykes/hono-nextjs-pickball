# Environment: add-tournament-schedules

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。`Worktree path` 填主 repo 路徑。

## Branch

- **Branch name**: `change/add-tournament-schedules`
- **Base branch**: `change/fix-rotation-footer-link-crash`（依序相疊，E2E 通過後依序合併進 `pre-develop`）

## Setup commands

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/add-tournament-schedules change/fix-rotation-footer-link-crash
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit
```

## Verification

- **Baseline tests**: 前端單元測試 403 檔／2153 it（推算，全套執行於 accept）、後端 34／271、核心套件 17／53；E2E `--list` 1413 個／89 檔
- **Initial commit hash**: `7f1b1aa2`（起初為 `094ec138`，之後併入 `fix-rotation-footer-link-crash`）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**：前端單元測試 ＋4 檔／＋9 it；`--list` ＋1 檔／＋4

## Teardown

合併進 `pre-develop` 並封存後：`git switch pre-develop` 與 `git branch -d change/add-tournament-schedules`。

## 注意事項

- 只停止自己啟動的程序；禁止任何遠端 Cloudflare 操作；不新增相依。
