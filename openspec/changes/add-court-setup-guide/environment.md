# Environment: add-court-setup-guide

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。`Worktree path` 填主 repo 路徑。

## Branch

- **Branch name**: `change/add-court-setup-guide`
- **Base branch**: `change/adopt-2027-rulebook`（依序相疊）

## Setup commands

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/add-court-setup-guide change/adopt-2027-rulebook
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit
```

## Verification

- **Baseline tests**: 前端單元測試全綠（`adopt-2027-rulebook` 完成後）
- **Initial commit hash**: `a4da5b5b`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**：前端單元測試 ＋1 檔／＋5 it；E2E `i18n` ＋1

## Teardown

合併進 `pre-develop` 並封存後：`git switch pre-develop` 與 `git branch -d change/add-court-setup-guide`。

## 注意事項

- 只停止自己啟動的程序；禁止任何遠端 Cloudflare 操作；不新增相依。
