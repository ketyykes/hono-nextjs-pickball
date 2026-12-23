<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: trim-font-css-and-cache-static-assets

> **依使用者既有裁決，在主 repo 分支進行，不使用 git worktree。** schema 的 worktree 路徑在此填主 repo 路徑，apply Step 0 以下方 `Worktree path` 為準。分支的建立、切換與合併只由 coordinator 執行。

## Branch

- **Branch name**: `change/trim-font-css-and-cache-static-assets`
- **Base branch**: `pre-develop`

## Setup commands

起點條件（propose 時所在分支為 `chore/playwright-1-66`，條件尚未滿足）：

- E2E gate 沒有占用工作樹，Playwright 升級（`nextjs-pickball/package.json`、`pnpm-lock.yaml`）已合併進 `pre-develop` 或已還原，已追蹤的檔案沒有未 commit 的改動。
- 允許的未追蹤項目只有 `openspec/changes/<change id>/`：本 change，以及尚未開工的其他 change（propose 時為 `improve-quiz-answer-feedback-a11y`、`show-hero-before-hydration`）。
- 本分支的 `docs:` commit 只執行 `git add openspec/changes/trim-font-css-and-cache-static-assets`，不得把其他 change 的目錄帶進來。

條件成立後由 coordinator 執行：

```bash
cd /Users/m2_24gb/Desktop/project/nextjs-pickball
git status --porcelain --untracked-files=no               # 必須為空
git status --porcelain                                    # 只能列出上述允許的未追蹤目錄
lsof -nP -iTCP:3005 -iTCP:8787 -sTCP:LISTEN               # 必須沒有輸出
git switch -c change/trim-font-css-and-cache-static-assets pre-develop
pnpm install
/tmp/heavy-lock.sh acquire nextjspickball "trim-font-css baseline"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm test
/tmp/heavy-lock.sh release nextjspickball
```

本 change 的 propose 文件若尚未 commit，切換後作為分支的第一個 commit（`docs:`）。

## 重負載

全套單元測試、全套 lint、build 依序執行：先以 `/tmp/heavy-lock.sh acquire nextjspickball "<說明>"` 取得鎖，再以 `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` 執行，最後 `/tmp/heavy-lock.sh release nextjspickball`。`gate.sh` 自行取鎖，不要先持鎖再呼叫。

build 需要連到 `fonts.googleapis.com` 與 `fonts.gstatic.com`；下載失敗時重跑一次，仍失敗就等網路恢復。

## Verification

- **Baseline tests**: 前端 298 檔／1773、核心 17／53、後端 34／271，全綠（2026-12-23）；lint 0 errors、2 warnings
- **Initial commit hash**: `3acbfc74`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo）
- **propose 時的改前基線**：字型 CSS 514,721 bytes、gzip 186,055、Noto Sans TC 540 條 `@font-face`／108 個檔案（既有 `.open-next`）
- **預期結果**：前端 ＋2 檔／＋4 個測試，後端、核心與 E2E 數量不變

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
cd /Users/m2_24gb/Desktop/project/nextjs-pickball
git switch pre-develop
git branch -d change/trim-font-css-and-cache-static-assets
```
