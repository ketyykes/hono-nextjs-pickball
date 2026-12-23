# Environment: improve-tour-two-bounce-and-landscape

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。schema 的 `Worktree path` 在此填主 repo 路徑，apply Step 0 的 cwd 檢查以它為準。
> 分支由 coordinator 建立與切換；其他角色不切分支、不 merge、不 push、不 stash、不 reset。

## Branch

- **Branch name**: `change/improve-tour-two-bounce-and-landscape`
- **Base branch**: `change/add-error-pages-and-landmarks`（前面的 change 依序相疊，待 E2E 通過後依序合併進 `pre-develop`）

## Setup commands

由 coordinator 執行。提案當下主資料夾正在實作其他 change，等工作樹乾淨後才開始：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/improve-tour-two-bounce-and-landscape pre-develop
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install --frozen-lockfile
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run app components/tour hooks i18n messages
```

全套單元測試的起點數字取前一個 change 的驗收紀錄，不重跑。

## 驗收指令

這些腳本在專案複本執行並自行管理重負載鎖，執行前不得先持有鎖。分支上的改動要先 commit，複本才取得到。

```bash
# tasks 6.1：tsc、lint、單元測試、離線 build、validate（複本 /tmp/pickball-accept）
~/pickball-e2e-resume/accept.sh improve-tour-two-bounce-and-landscape offline

# tasks 6.7：全瀏覽器 E2E（複本 /tmp/pickball-gate）
~/pickball-e2e-resume/gate-copy.sh change/improve-tour-two-bounce-and-landscape improve-tour-two-bounce-and-landscape

# tasks 6.8：以 6.1 的 build 啟動 preview（port 8799）
~/pickball-e2e-resume/preview.sh start
~/pickball-e2e-resume/preview.sh stop

# tasks 6.9、6.10：合併與封存（複本 /tmp/pickball-land，不 push）
~/pickball-e2e-resume/land.sh improve-tour-two-bounce-and-landscape "兩跳規則看得懂，手機橫放不裁切" < 驗收結果.json
~/pickball-e2e-resume/land.sh --finish improve-tour-two-bounce-and-landscape
```

## Verification

- **Baseline tests**: 前端單元測試 370 檔／2039 it（由前一 change 起點 365／2021 加上它新增的 5 檔、18 個 it；全套執行於 accept）、後端 34／271、核心套件 17／53；lint 0 errors／2 warnings；E2E `--list` 1371 個／83 檔；`openspec validate --specs --strict` 0 ERROR／147 WARNING
- **Initial commit hash**: `1d50edf3`
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**（相對 1.1）：前端單元測試 ＋3 檔／＋17 it；E2E `--list` ＋0 檔／＋12；後端與核心套件數量不變；lint 與 spec 警告不增加

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch pre-develop
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/improve-tour-two-bounce-and-landscape
```

## 注意事項

- 型別以 `pnpm -r exec tsc --noEmit` 的 exit code 為準，編輯器診斷不可信。
- 只停止自己啟動的程序，禁止 `pkill -f`。
- 禁止任何遠端 Cloudflare 操作；本 change 不碰資料庫，也不新增相依。
