# Environment: add-doubles-rotation-tables

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。`Worktree path` 填主 repo 路徑。
> 分支由 coordinator 建立與切換；其他角色不切分支、不 merge、不 push。

## Branch

- **Branch name**: `change/add-doubles-rotation-tables`
- **Base branch**: `change/add-live-board-my-status`（前面的 change 依序相疊，待 E2E 通過後依序合併進 `pre-develop`）

## Setup commands

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/add-doubles-rotation-tables change/add-live-board-my-status
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit
```

## Verification

- **Baseline tests**: 前端單元測試 392 檔／2123 it（推算，全套執行於 accept）、後端 34／271、核心套件 17／53；E2E `--list` 1404 個／87 檔
- **Initial commit hash**: `e7c2938d`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**（相對 1.1）：前端單元測試 ＋5 檔／＋11 it；`--list` ＋1 檔／＋3

## Teardown

合併進 `pre-develop` 並封存後：`git switch pre-develop` 與 `git branch -d change/add-doubles-rotation-tables`。

## 注意事項

- 型別以 `pnpm -r exec tsc --noEmit` 的 exit code 為準。
- 只停止自己啟動的程序；禁止任何遠端 Cloudflare 操作；不新增相依。
