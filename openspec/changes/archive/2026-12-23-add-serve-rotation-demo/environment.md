# Environment: add-serve-rotation-demo

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。schema 的 `Worktree path` 在此填主 repo 路徑，apply Step 0 的 cwd 檢查以它為準。
> 分支由 coordinator 建立與切換；其他角色不切分支、不 merge、不 push、不 stash、不 reset。

## Branch

- **Branch name**: `change/add-serve-rotation-demo`
- **Base branch**: `change/improve-tour-two-bounce-and-landscape`（前面的 change 依序相疊，待 E2E 通過後依序合併進 `pre-develop`）

## Setup commands

由 coordinator 執行，等工作樹乾淨、排在前面的 change 都已合併後才開始：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/add-serve-rotation-demo pre-develop
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install --frozen-lockfile
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run lib/scoreboard components/guide messages i18n "app/[locale]/page"
```

## 驗收指令

這些腳本在專案複本執行並自行管理重負載鎖，執行前不得先持有鎖。分支上的改動要先 commit，複本才取得到。

```bash
# tasks 5.1：tsc、lint、單元測試、離線 build、validate
~/pickball-e2e-resume/accept.sh add-serve-rotation-demo offline

# tasks 5.6：全瀏覽器 E2E
~/pickball-e2e-resume/gate-copy.sh change/add-serve-rotation-demo add-serve-rotation-demo

# tasks 5.7：以 5.1 的 build 啟動 preview（port 8799）
~/pickball-e2e-resume/preview.sh start
~/pickball-e2e-resume/preview.sh stop

# tasks 5.8、5.9：合併與封存（不 push）
~/pickball-e2e-resume/land.sh add-serve-rotation-demo "指南新增雙打發球輪轉互動" < 驗收結果.json
~/pickball-e2e-resume/land.sh --finish add-serve-rotation-demo
```

## Verification

- **Baseline tests**: 前端單元測試 373 檔／2053 it（由前一 change 起點 370／2039 加上它新增的 3 檔、14 個 it；全套執行於 accept）、後端 34／271、核心套件 17／53；lint 0 errors／2 warnings；E2E `--list` 1377 個／83 檔；`openspec validate --specs --strict` 0 ERROR／147 WARNING
- **Initial commit hash**: `b57c6813`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**（相對 1.1）：前端單元測試 ＋3 檔／＋13 it；`--list` ＋1 檔／＋10；後端與核心套件數量不變；lint 與 spec 警告不增加

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch pre-develop
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/add-serve-rotation-demo
```

## 注意事項

- 型別以 `pnpm -r exec tsc --noEmit` 的 exit code 為準，編輯器診斷不可信。
- 只停止自己啟動的程序，禁止 `pkill -f`。
- 禁止任何遠端 Cloudflare 操作；本 change 不碰資料庫，也不新增相依。
