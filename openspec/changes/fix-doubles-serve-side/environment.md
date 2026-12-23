# Environment: fix-doubles-serve-side

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。schema 的 `Worktree path` 在此填主 repo 路徑，apply Step 0 的 cwd 檢查以它為準。
> 分支由 coordinator 建立與切換；其他角色不切分支、不 merge、不 push、不 stash、不 reset。

## Branch

- **Branch name**: `change/fix-doubles-serve-side`
- **Base branch**: `change/add-daily-quiz-challenge`（前置 change 依序合併進 `pre-develop`；合併前 tasks 6.3 的比對起點為 `b2019559`）

## Setup commands

由 coordinator 執行。提案當下主資料夾正在實作其他 change，等工作樹乾淨後才開始：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/fix-doubles-serve-side pre-develop
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install --frozen-lockfile
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run lib/scoreboard components/scoreboard components/guide messages hooks/useRecordingSession "app/[locale]/page"
```

全套單元測試的起點數字取前一個 change 的驗收紀錄，不重跑。

## 驗收指令

這些腳本在專案複本執行並自行管理重負載鎖，執行前不得先持有鎖。分支上的改動要先 commit，複本才取得到。

```bash
# tasks 6.1：tsc、lint、單元測試、離線 build、validate（複本 /tmp/pickball-accept）
~/pickball-e2e-resume/accept.sh fix-doubles-serve-side offline

# tasks 6.6：全瀏覽器 E2E（複本 /tmp/pickball-gate）
~/pickball-e2e-resume/gate-copy.sh change/fix-doubles-serve-side fix-doubles-serve-side

# tasks 6.7：以 6.1 的 build 啟動 preview（port 8799）
~/pickball-e2e-resume/preview.sh start
~/pickball-e2e-resume/preview.sh stop

# tasks 6.8、6.9：合併與封存（複本 /tmp/pickball-land，不 push）
~/pickball-e2e-resume/land.sh fix-doubles-serve-side "修正雙打換發後的左右場與球場圖標示" < 驗收結果.json
~/pickball-e2e-resume/land.sh --finish fix-doubles-serve-side
```

## Verification

- **Baseline tests**: 前端 327 檔／1868（前置 change `add-share-preview-and-search-metadata` 實測 319／1841，加 `add-daily-quiz-challenge` 新增的 8 檔 27 個 it；由其驗收核對）、後端 34／271、核心 17／53；lint 0 errors／2 warnings；`validate --specs --strict` 0 ERROR／147 WARNING
- **Initial commit hash**: `b2019559`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**（相對 1.1）：前端單元測試 ＋1 檔／＋13 it；後端、核心套件與 E2E 數量不變；lint 與 spec 警告不增加

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch pre-develop
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/fix-doubles-serve-side
```

## 注意事項

- 型別以 `pnpm -r exec tsc --noEmit` 的 exit code 為準，編輯器診斷不可信。
- 只停止自己啟動的程序，禁止 `pkill -f`。
- 禁止任何遠端 Cloudflare 操作；本 change 不碰資料庫，也不新增相依。
