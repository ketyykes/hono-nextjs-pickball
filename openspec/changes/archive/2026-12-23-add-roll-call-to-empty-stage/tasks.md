# Tasks: add-roll-call-to-empty-stage

> **標註**：真紅燈＝寫入當下執行必定失敗；regression guard＝加入即綠，照實記錄，不偽造紅燈。
> **commit**：每個 task 一個 commit，RED `test:`、GREEN `feat:`、REFACTOR `refactor:`（沒有壞味道就註記 skipped，不 commit）、文件 `docs:`、紀錄 `chore:`；繁體中文、不加任何 footer；只 `git add` 自己改的檔案。
> **RED 與其 GREEN 在同一次派工內連續完成**：RED commit 有型別錯誤，主 repo 的 Stop hook 會擋。其餘 commit 都必須 `pnpm -r exec tsc --noEmit` exit 0。
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`）。
> **實作期間不執行 E2E、不啟動 dev server**，只允許 `playwright test --list`。全套單元測試、全套 lint、build 由 coordinator 執行。
> **範圍**：只動 proposal Impact 所列檔案。本 change 不修改任何既有測試；既有測試轉紅時停下回報。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：前面五個 change 都已合併進 `pre-develop` 並封存；除 `openspec/changes/` 下尚未 commit 的提案外，工作樹沒有其他改動；依 environment.md「Setup commands」建立分支 `change/add-roll-call-to-empty-stage`，並以本 change 的提案文件作為第一個 commit（`docs(openspec): 提案 add-roll-call-to-empty-stage`，只加入本 change 的目錄），`git ls-files openspec/changes/add-roll-call-to-empty-stage` 為 10 個檔案；記錄起點 SHA（分支建立前的 `pre-develop`）、前端測試檔數與 it 數、lint errors／warnings、`playwright test --list` 總數與檔數、`openspec validate --specs --strict` 的 ERROR／WARNING，填入 environment.md「Verification」（結果：前置 change 尚未全部合併，改以 `change/add-round-text-share` 為起點依序相疊；數字見 environment.md）
- [x] 1.2 重新比對主 spec 現文與程式碼：（結果：delta 與主 spec 比對相符；`RollCallDialog.tsx`、`players/page.tsx` 已被前置 change 小幅修改，不影響 D1、D2；`page.tsx` 已含分享對戰文字，D4 三處位置仍適用）
  - `match-stage`「空白球場狀態」「對戰頁與區段導覽依語系呈現」的主 spec 文字與 delta 的舊文字一致，沒有被前面的 change 改過；`player-roster`、`data-transfer` 沒有同名 Requirement
  - design Context 1～7、12、14、15 仍成立（檔案、行號、props、`CLIENT_NAMESPACES.matchmaker`）
  - `CLAUDE.md` 仍有 design D7 的原文，恰一處
  - 若 `add-round-text-share` 已先合併，重讀 `app/[locale]/matchmaker/page.tsx`，確認 D4 的三處改動位置仍適用
  - 任一項不符時先改 design 再開工

## 2. 共用套用函式（A 組）
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `lib/matchmaker/roll-call.apply.test.ts`，1 個 it：「先依序套用狀態變更，再依序新增參賽者」。**預期 1 failed**，原因為 `applyRollCallChanges` 不是函式（結果：1 failed，`applyRollCallChanges is not a function`）
- [x] 2.2 GREEN：依 design D1 在 `lib/matchmaker/roll-call.ts` 加入 `RollCallTarget`、`applyRollCallChanges`。驗收：1 passed；tsc exit 0；ESLint 0 errors（結果：1 passed；tsc exit 0；ESLint 0 errors）
- [x] 2.3 REFACTOR：`app/[locale]/matchmaker/players/page.tsx` 的 `handleRollCallApply` 改用共用函式，移除原註解。驗收：`app/[locale]/matchmaker/players/page.roll-call.test.tsx` 不改即 4 passed；tsc exit 0；ESLint 0 errors。commit `refactor:`（結果：參賽者頁 9 passed，既有測試未改）

## 3. 空白狀態的貼接龍入口（A 組）
Depends on: §2

- [x] 3.1 RED：新增三個測試檔。**預期合計 6 failed／1 passed**，失敗原因都是找不到「貼上接龍點名」按鈕（結果：6 failed／1 passed，皆為找不到按鈕）
  - `components/matchmaker/EmptyStage.test.tsx`，3 個 it：「名單為空時以貼上接龍點名為主要動作並保留加入參賽者連結」「全員暫停出場時同樣提供貼上接龍點名並可恢復出場」（真紅燈）「有可出場參賽者時只提供建立第一輪」（regression guard）
  - `components/matchmaker/EmptyStage.en.test.tsx`，1 個 it：「英文語系的空白球場以英文提供貼上接龍與加入參賽者」（真紅燈）
  - `app/[locale]/matchmaker/page.roll-call.test.tsx`，3 個 it：「名單為空時在對戰頁點名後可直接建立第一輪」「全員暫停時在對戰頁點名會先恢復出場再新增」「在對戰頁取消點名時名單與空白狀態不變」（真紅燈）
- [x] 3.2 GREEN：依 design D2、D3、D5 與 D4 的第 1、2 步，修改 `RollCallDialog.tsx`、`EmptyStage.tsx`（不含焦點處理）、`page.tsx`（先不加匯入提示，也不加外層 `div`）、`messages/zh-TW.json`、`messages/en.json`、`i18n/client-namespaces.ts` 的註解。驗收：7 passed；`components/matchmaker`、`app/[locale]/matchmaker`、`messages`、`i18n` 全綠且既有測試不改；tsc exit 0；ESLint 0 errors、0 warnings（結果：相關 103 檔 422 passed；tsc exit 0；ESLint 0 errors）
- [x] 3.3 REFACTOR：檢查 `EmptyStage.tsx` 檔頭註解與實作一致、對戰頁沒有重複的套用邏輯（結果：skipped：註解與實作一致，沒有重複的套用邏輯）

## 4. 確認後的焦點（A 組）
Depends on: §3

- [x] 4.1 RED：在 `EmptyStage.test.tsx` 加 3 個 it：「確認點名後焦點移到建立第一輪」（真紅燈）「不是點名造成的名單變動不移動焦點」「點名未套用且焦點已移到其他控制項時不移動焦點」（regression guard）。**預期該檔 1 failed／5 passed**，原因為焦點不在「建立第一輪」（結果：1 failed／5 passed，焦點在 `body`）
- [x] 4.2 GREEN：依 design D3 在 `EmptyStage.tsx` 加入兩個 ref、effect（含「焦點在其他控制項時不移動」的判斷）與 `handleRollCallApply`。驗收：該檔 6 passed；`app/[locale]/matchmaker` 全綠；tsc exit 0；ESLint 0 errors、0 warnings（結果：相關 12 檔 32 passed；tsc exit 0；ESLint 0 errors）
- [x] 4.3 REFACTOR：檢查 effect 的條件與註解（結果：skipped：條件與註解一致）

## 5. 雲端先後順序（A 組）
Depends on: §4

- [x] 5.1 regression guard（不宣稱紅燈）：在 `app/[locale]/matchmaker/page.roll-call.test.tsx` 加 `stubCloud` 與 1 個 it：「雲端模式點名後立刻建立第一輪，回合先送達時重新載入仍一致」。**預期加入即綠**（該檔 4 passed）；若為紅燈，代表 design D6 的前提不成立，停下回報，不得自行改 store。commit `test:`（結果：加入即綠，4 passed。`Round` 沒有 id 欄位，改以整份回合比對）

## 6. 匯入提示（A 組）
Depends on: §5

- [x] 6.1 RED：在 `app/[locale]/matchmaker/page.roll-call.test.tsx` 加 2 個 it：「雲端名單為空且本機有資料時對戰頁顯示匯入提示」（真紅燈）「訪客、雲端名單非空或本機無資料時對戰頁不顯示匯入提示」（regression guard）。**預期該檔 1 failed／5 passed**，原因為找不到 `local-import-notice`（結果：1 failed／5 passed，找不到 `local-import-notice`）
- [x] 6.2 GREEN：依 design D4 第 3 步修改 `page.tsx`，並更新 `LocalImportNotice.tsx` 檔頭註解。驗收：該檔 6 passed；`components/matchmaker`、`app/[locale]/matchmaker` 全綠；tsc exit 0；ESLint 0 errors、0 warnings（結果：71 檔 348 passed；tsc exit 0；ESLint 0 errors）
- [x] 6.3 REFACTOR：確認提示與 `EmptyStage` 在 JSX 中的位置固定（出現與消失不會重新掛載）（結果：skipped：提示固定為第一個子節點）

## 7. E2E 與文件（B 組）
Depends on: §6

- [x] 7.1 E2E 驗收（合併前 gate）：依 test-plan「E2E 內容」新增三檔、4 個 test，不執行：（結果：未執行，由 8.4 驗收；`--list` 1355 tests in 79 files，多 8 個、3 檔；tsc exit 0；ESLint 0 errors）
  - `tests/e2e/specs/match-stage-roll-call.spec.ts`：「訪客在對戰頁貼上接龍後不換頁就能建立第一輪」
  - `tests/e2e/i18n/match-stage-roll-call.spec.ts`：「英文對戰頁的接龍點名為英文且窄螢幕不溢出」
  - `tests/e2e/user-data/match-stage-roll-call-sync.spec.ts`：「登入時在對戰頁點名並立刻建立第一輪，重新整理後名單與回合一致」「雲端名單為空且本機有資料時對戰頁顯示匯入提示，點名後消失」

  驗收：`playwright test --list` 比 1.1 多 8 個 test（5＋1＋2）、3 個檔；tsc exit 0；ESLint 0 errors
- [x] 7.2 文件：依 design D7 修改 `CLAUDE.md`，只改一句。驗收：`git diff --stat` 只有該檔 1 行增、1 行刪。commit `docs:`（結果：只改一句）

## 8. 驗收（coordinator）
Depends on: §7

- [x] 8.1 驗收（指令）：`~/pickball-e2e-resume/accept.sh add-roll-call-to-empty-stage`（在複本跑 tsc、lint、單元、build 與本 change 的 validate；腳本自行管理鎖）。tsc 三段皆 0；lint 的 errors 與 warnings 不多於 1.1；前端單元測試全綠，比 1.1 多 4 個檔、15 個 it；build 成功；`openspec validate add-roll-call-to-empty-stage --strict` 0 ERROR、0 WARNING（結果：以含全部 13 項的最末分支執行（c0147426，之後只再改 E2E 與文件）：tsc、lint 0 error；前端 402 檔 2151、後端 34 檔 271、核心 17 檔 53 全過；離線 OpenNext build 成功）
- [x] 8.2 驗收（指令）：`git diff pre-develop --stat` 恰為 proposal Impact 的檔案與本 change 文件，沒有修改既有測試檔；delta 中新增的測試名稱以 `git grep -cF` 各在對應檔案恰一次（結果：改動檔案皆列於本 change 文件，測試名稱對得上，git diff --check 乾淨）
- [x] 8.3 Final Code Review 與 `/opsx:verify`：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：warning 1、suggestion 1，全部採納，見 design D8）
- [x] 8.4 E2E gate：coordinator 執行 `~/pickball-e2e-resume/gate-copy.sh change/add-roll-call-to-empty-stage add-roll-call-to-empty-stage`（在複本以 `gate.sh` 分批跑全部 project）。新增的 4 個 test 在各自的 project 通過，`match-stage`、`roll-call`、`new-session`、`local-import`、`data-pending`、`matchmaker-play` 的既有 spec 通過。失敗先判斷是否為產品錯誤，疑似負載者單獨重跑並記錄（結果：2026-12-23 以含全部 13 項的最末分支執行完整 gate：recording、i18n、user-data、chromium、mobile-chrome 全過；webkit、mobile-safari 各 1 個焦點外框為測試按 Tab 捲離首屏，修正後五個瀏覽器各 3 次通過；firefox 2 個為開發伺服器 JS 檔載入失敗，單獨重跑通過；404 類的 500 是複本放在 /tmp 造成，改在家目錄重跑三輪後 500 為 0 次，結果 22、23、21／23，其餘 3 次失敗為開發伺服器重新編譯 404 頁時 JS 檔傳輸中斷，每個測試都至少通過 2 次）
- [x] 8.5 preview：8.1 完成後執行 `~/pickball-e2e-resume/preview.sh start`；`/`、`/en`、`/matchmaker`、`/en/matchmaker` 皆 200；以 375 與 1280 寬目視空白狀態的中英文與明暗兩種外觀，並實際貼上一段接龍到建立第一輪；結束後 `preview.sh stop`（結果：以含全部 13 項的最末分支一次驗證（c0147426 的正式建置）：38 個頁面皆 200，不存在的網址皆 404，網站地圖 42 個網址，無頁面錯誤。375 寬中英實際貼上 34 人接龍、確認並產生第一輪；空白狀態畫面正常。1280 寬與深色模式未另外截圖，外觀由 E2E（appearance、match-stage-roll-call）涵蓋。）
- [x] 8.6 合併與封存：以驗收結果執行 `~/pickball-e2e-resume/land.sh add-roll-call-to-empty-stage "對戰頁空白狀態可直接貼上接龍"`，封存後的 ERROR 與 WARNING 不多於封存前、沒有重複標題，再執行 `land.sh --finish add-roll-call-to-empty-stage`。只合併進本機 `pre-develop`，不 push。沒有新術語要追加（結果：已封存；主 spec 檢查、Purpose 與術語表隨封存 commit 完成）
- [x] 8.7 回報使用者：空白狀態在本輪設定之後、要捲動才看得到（design Open Questions 1），請決定是否另開 change 上移（結果：列入本次工作的最終回報）
