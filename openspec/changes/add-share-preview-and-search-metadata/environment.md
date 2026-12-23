# Environment: add-share-preview-and-search-metadata

> **依使用者既有裁決，在主 repo 分支進行，不使用 git worktree。** schema 的 worktree 路徑在此填主 repo 路徑，apply Step 0 以下方 `Worktree path` 為準。分支的建立、切換與合併只由 coordinator 執行，agent 不得 merge、push、stash、reset。

## Branch

- **Branch name**: `change/add-share-preview-and-search-metadata`
- **Base branch**: `change/add-next-step-and-live-share-entry`（前置 change 依序合併進 `pre-develop`；合併前比對範圍用 `git diff change/add-next-step-and-live-share-entry...HEAD`）

## Setup commands

起點條件（撰寫時尚未滿足）：

- `trim-font-css-and-cache-static-assets`、`improve-quiz-answer-feedback-a11y`、`show-hero-before-hydration`、`add-next-step-and-live-share-entry` 皆已合併進 `pre-develop` 並封存。
- E2E 沒有占用工作樹，已追蹤的檔案沒有未 commit 的改動。
- 允許的未追蹤項目只有 `openspec/changes/` 下的本 change 與尚未開工的其他 change；commit 時只加入本 change 的目錄。

條件成立後由 coordinator 執行：

```bash
cd /Users/m2_24gb/Desktop/project/nextjs-pickball
git status --porcelain --untracked-files=no               # 必須為空
lsof -nP -iTCP:3005 -iTCP:8787 -sTCP:LISTEN               # 必須沒有輸出
git switch -c change/add-share-preview-and-search-metadata pre-develop
pnpm install --frozen-lockfile
/tmp/heavy-lock.sh acquire nextjspickball "add-share-preview baseline"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm test
/tmp/heavy-lock.sh release nextjspickball
```

本 change 的 propose 文件若尚未 commit，切換後作為分支的第一個 commit（`docs:`）。

## 重負載

全套單元測試、全套 lint、build（含 preview 的 build）依序執行：先 `/tmp/heavy-lock.sh acquire nextjspickball "<說明>"`，再 `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>`，成功或失敗都要 `/tmp/heavy-lock.sh release nextjspickball`。`gate.sh` 自行取鎖，不要先持鎖再呼叫。

產圖腳本（tasks 2.6）與 build 的字型都來自 npm 套件，不連線到字型服務；產圖只短暫啟動一次 Chromium，不需取鎖，但不得在別人的 E2E 執行時進行。

## Verification

- **Baseline tests**: 前端 314 檔／1827（前置 change 的實測值加預定新增數，由其驗收核對）、後端 34／271、核心 17／53；lint 0 errors／2 warnings；`--list` 1261 tests／68 files；`validate --specs --strict` 0 ERROR／147 WARNING
- **Initial commit hash**: `da47c073`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo）
- **預期結果**（相對於基線）：前端 ＋5 檔／＋13 個 it，後端與核心不變；`playwright test --list` ＋3 個、檔案數不變；lint 的 errors 與 warnings 不增加

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
cd /Users/m2_24gb/Desktop/project/nextjs-pickball
git switch pre-develop
git branch -d change/add-share-preview-and-search-metadata
```
