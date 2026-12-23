# Environment: fix-mobile-blocked-controls

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。schema 的 `Worktree path` 在此填主 repo 路徑，apply Step 0 的 cwd 檢查以它為準。
> 分支由 coordinator 建立與切換；其他角色不切分支、不 merge、不 push、不 stash、不 reset。

## Branch

- **Branch name**: `change/fix-mobile-blocked-controls`
- **Base branch**: `change/fix-doubles-serve-side`（前置 change 依序合併進 `pre-develop`；合併前 tasks 7.2 的比對起點為 `3292ae0f`）

## Setup commands

由 coordinator 執行。`fix-doubles-serve-side` 以前的 change 都合併封存，且除 `openspec/changes/` 下尚未 commit 的提案外沒有其他改動，才開始：

```bash
# 必須沒有輸出：只允許 openspec/changes/ 下未追蹤的提案
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain | grep -v '^?? openspec/changes/'
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/fix-mobile-blocked-controls pre-develop
# 提案文件作為分支的第一個 commit：accept.sh、land.sh 只取分支上的 commit
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball add openspec/changes/fix-mobile-blocked-controls
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball commit -m "docs(openspec): 提案 fix-mobile-blocked-controls"
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install
# baseline：在複本跑 tsc、lint、單元測試，不 build；腳本自行管理鎖
~/pickball-e2e-resume/accept.sh fix-mobile-blocked-controls nobuild
```

## 驗收指令

腳本都自行管理 `/tmp/heavy-lock.sh`，執行前不得先持有鎖。

```bash
# tasks 7.1：tsc、lint、單元、離線 build、validate（複本 /tmp/pickball-accept）
~/pickball-e2e-resume/accept.sh fix-mobile-blocked-controls offline
# tasks 7.4：全瀏覽器 E2E（複本 /tmp/pickball-gate）
~/pickball-e2e-resume/gate-copy.sh change/fix-mobile-blocked-controls fix-mobile-blocked-controls
# tasks 7.5：使用 7.1 建好的產物
~/pickball-e2e-resume/preview.sh start
~/pickball-e2e-resume/preview.sh stop
# tasks 7.6：合併並封存到本機 pre-develop（複本 /tmp/pickball-land）；驗收結果由標準輸入給入
~/pickball-e2e-resume/land.sh fix-mobile-blocked-controls "手機上對話框與專注模式的按鈕都按得到" < <驗收結果.json>
~/pickball-e2e-resume/land.sh --finish fix-mobile-blocked-controls
```

## Verification

- **Baseline tests**: 前端 328 檔／1885（前置 change 的累加值，由其驗收核對）、後端 34／271、核心 17／53；lint 0 errors／2 warnings；`--list` Total: 1271 tests in 70 files；`validate --specs --strict` 0 ERROR／147 WARNING
- **Initial commit hash**: `3292ae0f`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**（相對 1.1）：前端單元測試 ＋5 檔／＋14 it；`--list` ＋1 檔／＋21；lint 與 spec 警告不增加

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch pre-develop
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/fix-mobile-blocked-controls
```

## 注意事項

- 型別以 `pnpm -r exec tsc --noEmit` 的 exit code 為準，編輯器診斷不可信。
- 只停止自己啟動的程序，禁止 `pkill -f`。
- 禁止任何遠端 Cloudflare 操作；本 change 不碰資料庫，也不新增相依。
