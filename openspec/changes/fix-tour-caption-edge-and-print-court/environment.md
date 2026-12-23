# Environment: fix-tour-caption-edge-and-print-court

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。`Worktree path` 填主 repo 路徑。

## Branch

- **Branch name**: `change/fix-tour-caption-edge-and-print-court`
- **Base branch**: `pre-develop`

## Setup commands

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/fix-tour-caption-edge-and-print-court pre-develop
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit
```

## Verification

- **Baseline tests**: 前端單元測試 402 檔／2151 it、後端 34／271、核心套件 17／53（`c0147426` 的 accept 結果，之後沒有增減單元測試）；E2E `--list` 數量見 tasks 1.1
- **Initial commit hash**: `9d5c4d39`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**：前端單元測試 ＋0 檔／＋1 it；`--list` ＋1

## Teardown

合併進 `pre-develop` 並封存後：`git switch pre-develop` 與 `git branch -d change/fix-tour-caption-edge-and-print-court`。

## 注意事項

- 只停止自己啟動的程序；禁止任何遠端 Cloudflare 操作；不新增相依。
