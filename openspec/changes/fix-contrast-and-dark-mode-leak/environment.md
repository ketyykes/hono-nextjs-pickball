# Environment: fix-contrast-and-dark-mode-leak

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。schema 的 `Worktree path` 在此填主 repo 路徑，apply Step 0 的 cwd 檢查以它為準。
> 分支由 coordinator 建立與切換；其他角色不切分支、不 merge、不 push、不 stash、不 reset。

## Branch

- **Branch name**: `change/fix-contrast-and-dark-mode-leak`
- **Base branch**: `change/fix-mobile-blocked-controls`（前置 change 依序合併進 `pre-develop`；合併前比對範圍的起點為 `19377554`）

## Setup commands

由 coordinator 執行。提案當下主資料夾正被其他 change 使用，等它乾淨後才開始：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/fix-contrast-and-dark-mode-leak pre-develop
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install --frozen-lockfile
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run components/scoreboard components/guide components/layout components/matchmaker components/ui app/globals
```

全套單元測試的起點數字取前一個 change 的驗收紀錄，不重跑。

## 驗收指令

這些腳本在專案複本執行並自行管理重負載鎖，執行前不得先持有鎖：

```bash
# tasks 7.1：tsc、lint、單元測試、離線 build、validate（複本 /tmp/pickball-accept）
~/pickball-e2e-resume/accept.sh fix-contrast-and-dark-mode-leak offline

# tasks 7.4：全瀏覽器 E2E（複本 /tmp/pickball-gate）
~/pickball-e2e-resume/gate-copy.sh change/fix-contrast-and-dark-mode-leak fix-contrast-and-dark-mode-leak

# tasks 7.5：preview（port 8799，使用 7.1 的建置）
~/pickball-e2e-resume/preview.sh start
~/pickball-e2e-resume/preview.sh stop

# tasks 7.6：合併進 pre-develop 並封存（複本 /tmp/pickball-land，不 push）
~/pickball-e2e-resume/land.sh fix-contrast-and-dark-mode-leak "提高計分板對比並固定淺色外觀" < 驗收結果.json
~/pickball-e2e-resume/land.sh --finish fix-contrast-and-dark-mode-leak
```

## Verification

- **Baseline tests**: 前端 333 檔／1902（前置 change 的累加值，由其驗收核對）、後端 34／271、核心 17／53；lint 0 errors／2 warnings；`--list` Total: 1292 tests in 71 files；`validate --specs --strict` 0 ERROR／150 WARNING（本分支實測；封存時以合併前的 `pre-develop` 重新取值）
- **Initial commit hash**: `19377554`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**（相對 1.1）：前端單元測試 ＋6 檔／＋19 it；`--list` ＋1 檔／＋20；lint 與 spec 警告不增加

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch pre-develop
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/fix-contrast-and-dark-mode-leak
```

## 注意事項

- 型別以 `pnpm -r exec tsc --noEmit` 的 exit code 為準，編輯器診斷不可信。
- 只停止自己啟動的程序，禁止 `pkill -f`。
- 禁止任何遠端 Cloudflare 操作；本 change 不碰資料庫，也不新增相依。
