# Environment: add-round-text-share

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。schema 的 `Worktree path` 在此填主 repo 路徑，apply Step 0 的 cwd 檢查以它為準。
> 分支由 coordinator 建立與切換；其他角色不切分支、不 merge、不 push、不 stash、不 reset。

## Branch

- **Branch name**: `change/add-round-text-share`
- **Base branch**: `change/add-player-type-quiz`（前置 change 尚未全部合併，依序相疊；最後合併目標仍為 `pre-develop`）

## Setup commands

由 coordinator 執行。前面五個 change 都合併封存、工作樹乾淨後才開始（提案當下工作樹正被其他 change 使用）：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/add-round-text-share pre-develop
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install --frozen-lockfile
/tmp/heavy-lock.sh acquire nextjspickball "add-round-text-share baseline"
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run
python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball lint
/tmp/heavy-lock.sh release nextjspickball
```

成功或失敗都要 release。

## 驗收指令

都在複本執行，不佔用主資料夾；腳本自行管理鎖，執行前不得先持有。分支上的改動要先 commit，複本才取得到。

```bash
# tasks 7.1：tsc、lint、單元測試、build、validate（複本 /tmp/pickball-accept）
~/pickball-e2e-resume/accept.sh add-round-text-share
# tasks 7.6：全瀏覽器 E2E（複本 /tmp/pickball-gate）
~/pickball-e2e-resume/gate-copy.sh change/add-round-text-share add-round-text-share
# tasks 7.7：以 7.1 的 build 啟動 preview（port 8799）
~/pickball-e2e-resume/preview.sh start
~/pickball-e2e-resume/preview.sh stop
# tasks 7.8、7.9：合併與封存（複本 /tmp/pickball-land，不 push）
~/pickball-e2e-resume/land.sh add-round-text-share "對戰頁可把本輪對戰分享成純文字" < <驗收結果.json>
~/pickball-e2e-resume/land.sh --finish add-round-text-share
```

## Verification

- **Baseline tests**: 前端 355 檔／1979（前置 change 的累加值，由其驗收核對）、後端 34／271、核心 17／53；lint 0 errors／2 warnings；`--list` 1336 tests in 76 files；`validate --specs --strict` 0 ERROR／147 WARNING
- **Initial commit hash**: `8feaddf1`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**（相對 1.1）：前端單元測試 ＋4 檔／＋17 it；`--list` ＋0 檔／＋11；lint 不增加；spec 警告 −1（「對戰頁的匯出入口與可用狀態」本文縮短到 500 字元內）

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch pre-develop
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/add-round-text-share
```

## 注意事項

- 型別以 `pnpm -r exec tsc --noEmit` 的 exit code 為準，編輯器診斷不可信。
- 只停止自己啟動的程序，禁止 `pkill -f`。
- 禁止任何遠端 Cloudflare 操作；本 change 不碰資料庫，也不新增相依。
