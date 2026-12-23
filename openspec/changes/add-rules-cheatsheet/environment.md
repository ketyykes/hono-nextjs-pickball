# Environment: add-rules-cheatsheet

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。`Worktree path` 填主 repo 路徑。
> 分支由 coordinator 建立與切換；其他角色不切分支、不 merge、不 push。

## Branch

- **Branch name**: `change/add-rules-cheatsheet`
- **Base branch**: `change/add-score-call-drill`（前面的 change 依序相疊，待 E2E 通過後依序合併進 `pre-develop`）

## Setup commands

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/add-rules-cheatsheet change/add-score-call-drill
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit
```

## Verification

- **Baseline tests**: 前端單元測試 384 檔／2100 it（推算，全套執行於 accept）、後端 34／271、核心套件 17／53；lint 0 errors／2 warnings；E2E `--list` 1400 個／86 檔
- **Initial commit hash**: `6a311421`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**（相對 1.1）：前端單元測試 ＋5 檔／＋10 it；`--list` ＋1 檔／＋3

## Teardown

合併進 `pre-develop` 並封存後：`git switch pre-develop` 與 `git branch -d change/add-rules-cheatsheet`。

## 注意事項

- 型別以 `pnpm -r exec tsc --noEmit` 的 exit code 為準。
- 只停止自己啟動的程序；禁止任何遠端 Cloudflare 操作；不新增相依。
