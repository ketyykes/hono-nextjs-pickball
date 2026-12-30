# Environment: save-large-recordings

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。

## Branch

- **Branch name**: `change/save-large-recordings`
- **Base branch**: `pre-develop`

## Setup commands

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/save-large-recordings pre-develop
```

## Verification

- **Baseline tests**: 前端以 `lib/scoreboard`、`components/scoreboard` 為準（見 tasks 1.1）
- **Initial commit hash**: `955576bd`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**：前端單元 ＋15 it；E2E ＋2 test

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch pre-develop
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/save-large-recordings
```

## 注意事項

- 工作樹另有與本 change 無關的改動（停用 superpowers：`.claude/settings.json`、`.claude/agents/nextjs-expert.md`），commit 時不要帶進來。
- :3005 與 :8787 的 dev server 由本 session 於 2026-12-29 啟動，使用者可能正在看；跑 E2E gate 需要停掉時，結束後以 `pnpm dev` 重新啟動。只停止自己啟動的程序。
- 禁止任何遠端 Cloudflare 操作；本 change 不碰資料庫，也不新增相依。
