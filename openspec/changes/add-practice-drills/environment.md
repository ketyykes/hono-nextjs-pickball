# Environment: add-practice-drills

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。`Worktree path` 填主 repo 路徑。

## Branch

- **Branch name**: `change/add-practice-drills`
- **Base branch**: `change/add-rule-disputes-page`（依序相疊）

## Setup commands

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/add-practice-drills change/add-rule-disputes-page
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit
```

## Verification

- **Baseline tests**: 以 `change/add-rule-disputes-page` 的驗收結果為準（其 tasks 5.1、5.4）
- **Initial commit hash**: `a8a9716d`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**：前端單元測試 ＋1 檔／＋3 it（清單型測試另隨新頁增加）；E2E `--list` ＋1

## Teardown

合併進 `pre-develop` 並封存後：`git switch pre-develop` 與 `git branch -d change/add-practice-drills`。

## 注意事項

- 只停止自己啟動的程序；禁止任何遠端 Cloudflare 操作；不新增相依。
