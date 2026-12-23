# Environment: fix-guide-text-legibility

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。`Worktree path` 填主 repo 路徑。

## Branch

- **Branch name**: `change/fix-guide-text-legibility`
- **Base branch**: `change/add-court-setup-guide`（依序相疊）

## Setup commands

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/fix-guide-text-legibility change/add-court-setup-guide
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit
```

## Verification

- **Baseline tests**: 前端單元測試 418 檔／2202 it、後端 34／271、核心套件 17／53
- **Initial commit hash**: `c3e901a1`（`change/add-court-setup-guide` 的末端）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**：前端單元測試 ＋1 檔／＋3 it；E2E 五個瀏覽器 project 各 ＋2

## Teardown

合併進 `pre-develop` 並封存後：`git switch pre-develop` 與 `git branch -d change/fix-guide-text-legibility`。

## 注意事項

- 只停止自己啟動的程序；禁止任何遠端 Cloudflare 操作；不新增相依。
