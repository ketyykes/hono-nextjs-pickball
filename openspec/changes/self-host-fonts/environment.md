<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: self-host-fonts

> **依使用者既有裁決，在主 repo 分支進行，不使用 git worktree。** schema 的 worktree 路徑在此填主 repo 路徑，apply Step 0 以下方 `Worktree path` 為準。分支的建立、切換與合併只由 coordinator 執行。

## Branch

- **Branch name**: `change/self-host-fonts`
- **Base branch**: `pre-develop`

## Setup commands

起點條件：

- `show-hero-before-hydration` 已合併進 `pre-develop` 並封存。
- 沒有其他 agent 或 E2E gate 占用工作樹，已追蹤的檔案沒有未 commit 的改動。
- 允許的未追蹤項目只有 `openspec/changes/<change id>/`。本分支的 `docs:` commit 只 `git add openspec/changes/self-host-fonts`。

條件成立後由 coordinator 執行：

```bash
cd /Users/m2_24gb/Desktop/project/nextjs-pickball
git status --porcelain --untracked-files=no               # 必須為空
lsof -nP -iTCP:3005 -iTCP:8787 -sTCP:LISTEN               # 必須沒有輸出
git switch -c change/self-host-fonts pre-develop
pnpm install
/tmp/heavy-lock.sh acquire nextjspickball "self-host-fonts baseline"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm test
/tmp/heavy-lock.sh release nextjspickball
```

本 change 的 propose 文件若尚未 commit，切換後作為分支的第一個 commit（`docs:`）。

## 重負載

全套單元測試、全套 lint、build 依序執行：先以 `/tmp/heavy-lock.sh acquire nextjspickball "<說明>"` 取得鎖，再以 `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` 執行，最後 `/tmp/heavy-lock.sh release nextjspickball`。`gate.sh` 自行取鎖，不要先持鎖再呼叫。

只有 `pnpm add` 與 `pnpm install` 需要連到 npm registry；之後的 build 與 dev server 都不需要對外連線。

## Verification

- **Baseline tests**: 前端 307 檔／1801（起點由 show-hero-before-hydration 與 improve-quiz-answer-feedback-a11y 疊合而成，依兩者實測值加總，4.3 以實跑核對）、核心 17／53、後端 34／271；lint 0 errors／2 warnings
- **Initial commit hash**: `a25bbb15`（`change/improve-quiz-answer-feedback-a11y`，其 E2E gate 同時進行；依序合併進 `pre-develop`）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo）
- **propose 時的改前基線**：首頁樣式表合計 188,852 bytes、gzip 52,914；112 個字型檔；每頁 3 個字型 preload（2026-12-23 建置產物）
- **預期結果**：前端 ＋1 檔／＋4 個測試（`fonts.test.ts` 2 → 5、新增 `site-document.test.tsx` 1），後端、核心與 E2E 數量不變

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
cd /Users/m2_24gb/Desktop/project/nextjs-pickball
git switch pre-develop
git branch -d change/self-host-fonts
```
