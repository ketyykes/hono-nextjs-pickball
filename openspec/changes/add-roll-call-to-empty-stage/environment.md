# Environment: add-roll-call-to-empty-stage

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。schema 的 `Worktree path` 在此填主 repo 路徑，apply Step 0 的 cwd 檢查以它為準。
> 分支由 coordinator 建立與切換；其他角色不切分支、不 merge、不 push、不 stash、不 reset。

## Branch

- **Branch name**: `change/add-roll-call-to-empty-stage`
- **Base branch**: `change/add-round-text-share`（前置 change 尚未全部合併，依序相疊；最後合併目標仍為 `pre-develop`）

## Setup commands

由 coordinator 執行。前面五個 change 都合併封存，且除 `openspec/changes/` 下尚未 commit 的提案外沒有其他改動，才開始（提案當下工作樹正被 E2E 使用）：

```bash
# 必須沒有輸出：只允許 openspec/changes/ 下未追蹤的提案
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain | grep -v '^?? openspec/changes/'
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/add-roll-call-to-empty-stage pre-develop
# 提案文件作為分支的第一個 commit：accept.sh、land.sh 只取分支上的 commit，沒有 commit 就找不到本 change
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball add openspec/changes/add-roll-call-to-empty-stage
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball commit -m "docs(openspec): 提案 add-roll-call-to-empty-stage"
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
# baseline：在複本跑 tsc、lint、單元測試，不 build；腳本自行管理鎖
~/pickball-e2e-resume/accept.sh add-roll-call-to-empty-stage nobuild
```

## 驗收指令

腳本都自行管理 `/tmp/heavy-lock.sh`，執行前不得先持有鎖。

```bash
# tasks 8.1：tsc、lint、單元、build、validate（複本 /tmp/pickball-accept）
~/pickball-e2e-resume/accept.sh add-roll-call-to-empty-stage
# tasks 8.4：全瀏覽器 E2E（複本 /tmp/pickball-gate）
~/pickball-e2e-resume/gate-copy.sh change/add-roll-call-to-empty-stage add-roll-call-to-empty-stage
# tasks 8.5：使用 8.1 建好的產物
~/pickball-e2e-resume/preview.sh start
~/pickball-e2e-resume/preview.sh stop
# tasks 8.6：合併並封存到本機 pre-develop（複本 /tmp/pickball-land）；驗收結果由標準輸入給入
~/pickball-e2e-resume/land.sh add-roll-call-to-empty-stage "對戰頁空白狀態可直接貼上接龍" < <驗收結果.json>
~/pickball-e2e-resume/land.sh --finish add-roll-call-to-empty-stage
```

## Verification

- **Baseline tests**: 前端 359 檔／1997 it（由前一 change 起點的 355／1979 加上它新增的 4 檔、18 個 it 推算，全套執行於 8.1）、`--list` 1347 tests／76 檔（實測）；lint 0 errors／2 warnings；`validate --specs --strict` 0 ERROR／147 WARNING
- **Initial commit hash**: `518439e0`（`change/add-round-text-share`）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**（相對 1.1）：前端單元測試 ＋4 檔／＋15 it；`--list` ＋3 檔／＋8；lint 與 spec 警告不增加

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch pre-develop
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/add-roll-call-to-empty-stage
```

## 注意事項

- 型別以 `pnpm -r exec tsc --noEmit` 的 exit code 為準，編輯器診斷不可信。
- 只停止自己啟動的程序，禁止 `pkill -f`。
- 禁止任何遠端 Cloudflare 操作；本 change 不碰資料庫結構，也不新增相依。
