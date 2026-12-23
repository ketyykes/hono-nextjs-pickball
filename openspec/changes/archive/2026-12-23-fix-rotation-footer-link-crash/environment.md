# Environment: fix-rotation-footer-link-crash

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。`Worktree path` 填主 repo 路徑。

## Branch

- **Branch name**: `change/fix-rotation-footer-link-crash`
- **Base branch**: `change/fix-tour-caption-edge-and-print-court`（依序相疊）

## Setup commands

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/fix-rotation-footer-link-crash change/fix-tour-caption-edge-and-print-court
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit
```

## Verification

- **Baseline tests**: 前端單元測試 402 檔／2152 it（推算）、後端 34／271、核心套件 17／53；E2E `--list` 1412 個／89 檔
- **Initial commit hash**: `cd08bc4c`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**：前端單元測試 ＋1 檔／＋1 it；`--list` ＋1

## Teardown

合併進 `pre-develop` 並封存後：`git switch pre-develop` 與 `git branch -d change/fix-rotation-footer-link-crash`。

## 注意事項

- 只停止自己啟動的程序；禁止任何遠端 Cloudflare 操作；不新增相依。
