# Environment: show-hero-before-hydration

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。schema 的 worktree 欄位在此填主 repo 路徑，apply Step 0 以它檢查 cwd。
> 分支由 coordinator 建立與切換。agent 不得切換分支、merge、push、stash、reset。

## Branch

- **Branch name**: `change/show-hero-before-hydration`
- **Base branch**: `pre-develop`

## Setup commands

起點條件（撰寫提案時工作樹在 `chore/playwright-1-66`，尚未滿足）：

- E2E gate 沒有占用工作樹，`nextjs-pickball/package.json` 與 `pnpm-lock.yaml` 的 Playwright 升級已合併進 `pre-develop` 或已還原。
- 允許存在的未追蹤項目只有 `openspec/changes/` 下的本 change，以及尚未開工的其他 change（撰寫時為 `improve-quiz-answer-feedback-a11y`、`trim-font-css-and-cache-static-assets`）。commit 時只加入本 change 的目錄。

coordinator 建立分支後，由 leader 執行（tasks 1.1）：

```bash
cd /Users/m2_24gb/Desktop/project/nextjs-pickball
git branch --show-current     # 必須為 change/show-hero-before-hydration
git status --porcelain --untracked-files=no   # 必須為空
git status --porcelain        # 只能列出上述允許的未追蹤目錄
pnpm install --frozen-lockfile
/tmp/heavy-lock.sh acquire nextjspickball "show-hero-before-hydration baseline"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm test
/tmp/heavy-lock.sh release nextjspickball
```

## Verification

- **Baseline tests**：尚未執行（撰寫提案時工作樹正被 E2E 使用，不跑測試）。apply 1.1 實測後填入。參考值：2026-12-23 前一個 change 合併後為前端 298 檔／1773 測試、後端 34／271、核心 17／53
- **Initial commit hash**：apply 1.1 填入（撰寫提案時 `pre-develop` 為 `a33a5dfc`）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，不是 linked worktree）
- **完成後預期**（相對於基線）：前端 +3 檔／+9 個 it，後端與核心不變；`playwright test --list` +30 個、+1 檔；lint 錯誤與警告數不變；封存後 spec 的 WARNING 不多於封存前（撰寫時為 150）

## Teardown

合併進 `pre-develop` 且封存後，由 coordinator 執行：

```bash
cd /Users/m2_24gb/Desktop/project/nextjs-pickball
git switch pre-develop
git branch -d change/show-hero-before-hydration
```
