<!--
This file is a mandatory schema output; it records the isolated work environment.
The apply phase reads it on every start to confirm work is happening in the
correct worktree.
-->

# Environment: self-host-fonts

> **依使用者既有裁決，在主 repo 分支進行，不使用 git worktree。** schema 的 worktree 路徑在此填主 repo 路徑，apply Step 0 以下方 `Worktree path` 為準。分支的建立、切換與合併只由 coordinator 執行。

## Branch

- **Branch name**: `change/self-host-fonts`
- **Base branch**: `change/improve-quiz-answer-feedback-a11y`（`a25bbb15`，含 `show-hero-before-hydration`）。原訂為 `pre-develop`；兩個前置 change 還在等 E2E gate，尚未合併，所以改為疊在其上。合併目標仍為 `pre-develop`，順序為 `show-hero-before-hydration` → `improve-quiz-answer-feedback-a11y` → 本 change

## Setup commands

起點條件：

- `show-hero-before-hydration` 已合併進 `change/improve-quiz-answer-feedback-a11y`，分支由後者建立。（原訂條件為「已合併進 `pre-develop` 並封存」，開工時未成立，見上方 Base branch。）
- 沒有其他 agent 或 E2E gate 占用工作樹，已追蹤的檔案沒有未 commit 的改動。
- 允許的未追蹤項目只有 `openspec/changes/<change id>/`。本分支的 `docs:` commit 只 `git add openspec/changes/self-host-fonts`。

條件成立後由 coordinator 執行：

```bash
cd /Users/m2_24gb/Desktop/project/nextjs-pickball
git status --porcelain --untracked-files=no               # 必須為空
lsof -nP -iTCP:3005 -iTCP:8787 -sTCP:LISTEN               # 必須沒有輸出
git switch -c change/self-host-fonts change/improve-quiz-answer-feedback-a11y
pnpm install
/tmp/heavy-lock.sh acquire nextjspickball "self-host-fonts baseline"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm test
/tmp/heavy-lock.sh release nextjspickball
```

本 change 的 propose 文件若尚未 commit，切換後作為分支的第一個 commit（`docs:`）。

## 比對範圍

本 change 的範圍（test-plan C4、C5）一律以前置分支為基準；兩個前置 change 合併進 `pre-develop` 之前，`git diff pre-develop` 會多列出它們的檔案：

```bash
git diff change/improve-quiz-answer-feedback-a11y...HEAD --stat
```

若前置 change 先合併並刪除分支，本分支也已更新到新的 `pre-develop`，改用 `git diff pre-develop...HEAD`。

## 重負載

全套單元測試、全套 lint、build 依序執行：先以 `/tmp/heavy-lock.sh acquire nextjspickball "<說明>"` 取得鎖，再以 `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` 執行，最後 `/tmp/heavy-lock.sh release nextjspickball`。`gate.sh` 自行取鎖，不要先持鎖再呼叫。

只有 `pnpm add` 與 `pnpm install` 需要連到 npm registry；之後的 build 與 dev server 都不需要對外連線。

## Verification

- **Baseline tests**: 前端 307 檔／1801（**推算值，未在起點實跑**：起點由 show-hero-before-hydration 與 improve-quiz-answer-feedback-a11y 疊合而成，依兩者實測值加總，4.3 以實跑核對）、核心 17／53、後端 34／271；lint 0 errors／2 warnings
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
