# Tasks: fix-mobile-blocked-controls

> **標註**：真紅燈＝寫入當下執行必定失敗；regression guard＝加入即綠，照實記錄，不偽造紅燈。
> **commit**：每個 task 一個 commit，RED `test:`、GREEN `fix:`、REFACTOR `refactor:`（沒有壞味道就註記 skipped，不 commit）、文件 `docs:`、紀錄 `chore:`；繁體中文、不加任何 footer；只 `git add` 自己改的檔案。
> **RED 與其 GREEN 在同一次派工內連續完成**。3.1 的 RED 有型別錯誤，主 repo 的 Stop hook 會擋；其餘 commit 都必須 `pnpm -r exec tsc --noEmit` exit 0。
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`）。
> **實作期間不執行 E2E、不啟動 dev server**，只允許 `playwright test --list`。全套單元測試、全套 lint、build 由 coordinator 執行。
> **範圍**：只動 proposal Impact 所列檔案；既有測試只允許 design「授權修改的既有測試」的改動，其他既有測試轉紅時停下回報。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：`fix-doubles-serve-side` 以前的 change 都已合併進 `pre-develop` 並封存；除 `openspec/changes/` 下尚未 commit 的提案外，工作樹沒有其他改動；依 environment.md「Setup commands」建立分支並以本 change 的提案文件作為第一個 commit。記錄起點 SHA、前端測試檔數與 it 數、lint errors／warnings、`playwright test --list` 總數與檔數、`openspec validate --specs --strict` 的 ERROR／WARNING，填入 environment.md「Verification」（結果：見 environment.md；疊在 change/fix-doubles-serve-side 之上，前置 change 尚未全部合併，基線為累加值）
- [x] 1.2 重新比對主 spec 現文與程式碼（結果：三條 MODIFIED 與主 spec 各只差 1 行，皆為層級敘述；五條 ADDED 在主 spec 都沒有同名；`z-50` 共 14 行＝ui 5／tour 2／註解 7；最高層級仍為 120；Context 2、5、8、11、12 核對程式碼後仍成立）：
  - `scoreboard`「專注模式」、`scoreboard-recording`「相機預覽懸浮框」、`user-data-sync`「session 無法確認時的阻擋畫面與本機備援」的主 spec 文字，除本 change 改的層級敘述外與 delta 一致；五條 ADDED Requirement（`site-navbar` 1、`player-roster` 2、`scoreboard` 2）在主 spec 沒有同名 Requirement
  - `git grep -nwF 'z-50' -- nextjs-pickball/components nextjs-pickball/app nextjs-pickball/lib nextjs-pickball/hooks nextjs-pickball/tests` 恰為 14 行：`components/ui/` 5 行、`components/tour/` 2 行（不改）、design D7 的註解 7 行
  - 沒有新的元素層級高於 120；design Context 2、5、8、11、12 仍成立（12 只核對程式碼，不重新開瀏覽器）
  - 任一項不符時先改 design 與 delta 再開工

## 2. 對話框的高度、層級與關閉鈕（A 組）
Depends on: §1

- [x] 2.1 RED：新增 `components/ui/dialog.layout.test.tsx`，4 個 it：「對話框與確認框都有視窗高度上限並可在框內捲動」「對話框、確認框與下拉選單的層級高於導覽列與換發提示」「對話框關閉鈕的點擊範圍至少 44px」（真紅燈）「自訂高度上限的對話框維持自己的設定」（regression guard）。**預期 3 failed／1 passed**，原因依序為缺高度與捲動 class、取不到 `z-[n]`、缺偽元素 class（結果：3 failed／1 passed；依序為 class 清單沒有 max-h-[calc(100dvh-2rem)]、五個 z-[n] 皆為 null、關閉鈕缺 after:absolute 與 after:-inset-3.5）
- [x] 2.2 GREEN：依 design D1、D2、D3 修改 `components/ui/{dialog,alert-dialog,select}.tsx`；`dialog.tsx` 檔頭註解補一句「層級、高度上限與關閉鈕點擊範圍也是自訂的，由 dialog.layout.test.tsx 守住」。驗收：4 passed；`components/ui`、`components/matchmaker`、`components/scoreboard` 全綠且既有測試不改；tsc exit 0；ESLint 0 errors（結果：4 passed；三個目錄共 72 檔 359 個 it 全綠，既有測試未改；tsc 三個 workspace exit 0；ESLint 0 errors／0 warnings）
- [x] 2.3 REFACTOR：確認五處 `z-[130]` 同值，沒有殘留 `z-50`（結果：五處皆為 z-[130]，components/ui 無 z-50；沒有壞味道，skipped）

## 3. 參賽者頁的焦點還原（A 組）
Depends on: §2

- [x] 3.1 RED：新增兩個測試檔。**預期 `lib/dialogFocus.test.ts` 整檔載入失敗（0 個 it 執行）、`page.focus.test.tsx` 5 failed**，後者原因都是 `document.activeElement` 為 `body`（結果：dialogFocus.test.ts 因 ./dialogFocus 不存在而整檔載入失敗、0 個 it 執行；page.focus.test.tsx 5 failed，document.activeElement 皆為 body；tsc 只有這個缺模組的 TS2307）
  - `lib/dialogFocus.test.ts`，3 個 it：「開啟的按鈕還在時焦點回到它且不捲動頁面」「開啟的按鈕已移除時焦點移到替代元素」「沒有可還原的元素時只取消預設行為」
  - `app/[locale]/matchmaker/players/page.focus.test.tsx`，5 個 it：「取消新增參賽者後焦點回到頁首的新增按鈕」「由空名單入口取消時焦點回到入口，新增成功後移到名單標題」「編輯參賽者後焦點回到該列的編輯按鈕」「取消刪除後焦點回到刪除按鈕，確認刪除後移到名單標題」「點擊未讓按鈕取得焦點時仍能還原」
- [x] 3.2 GREEN：依 design D4 新增 `lib/dialogFocus.ts`，修改 `EmptyRoster.tsx`、`PlayerCard.tsx`、`PlayerList.tsx`、`players/page.tsx`。驗收：8 passed；`components/matchmaker`、`app/[locale]/matchmaker` 全綠且既有測試不改；tsc exit 0；ESLint 0 errors、0 warnings（結果：8 passed；components/matchmaker 與 app/[locale]/matchmaker 共 59 檔 306 個 it 全綠，既有測試未改；tsc exit 0；ESLint 0 errors／0 warnings）
- [x] 3.3 REFACTOR：檢查 `players/page.tsx`、`PlayerList.tsx` 檔頭註解與實作一致（結果：兩檔檔頭註解仍與實作一致，不需改；沒有壞味道，skipped）

## 4. 重置確認的焦點還原（A 組）
Depends on: §3

- [x] 4.1 RED（真紅燈）：新增 `components/scoreboard/ActionBar.focus.test.tsx`，1 個 it：「取消或確認重置後焦點回到重置按鈕」。**預期 1 failed**，原因為取消後焦點在 `body`（結果：1 failed；取消後 document.activeElement 為 body，不是重置按鈕）
- [x] 4.2 GREEN：依 design D5 修改 `ActionBar.tsx`。驗收：1 passed；`ActionBar.en.test.tsx` 不改即綠；`components/scoreboard` 全綠；tsc exit 0；ESLint 0 errors（結果：1 passed；ActionBar.en.test.tsx 未改即綠；components/scoreboard 20 檔 68 個 it 全綠；tsc exit 0；ESLint 0 errors／0 warnings）
- [x] 4.3 REFACTOR：確認沒有殘留 `confirmOpen` 與未使用的 `useState` 匯入（結果：沒有殘留；沒有壞味道，skipped）

## 5. 專注模式的轉向提示（A 組）
Depends on: §4

- [x] 5.1 RED（真紅燈）：新增 `components/scoreboard/Scoreboard.focus-mode.test.tsx`，1 個 it：「直向專注模式的提示橫幅右側讓出退出鈕的位置」。**預期 1 failed**，原因為進入專注模式後橫幅沒有 `pr-14`（橫幅本身找得到）（結果：1 failed；進入專注模式後橫幅仍找得到，但 class 清單沒有 pr-14）
- [x] 5.2 GREEN：依 design D6 修改 `OrientationHint.tsx`、`Scoreboard.tsx`。驗收：1 passed；`OrientationHint*.test.tsx` 不改即綠；`components/scoreboard` 全綠；tsc exit 0；ESLint 0 errors（結果：1 passed；OrientationHint*.test.tsx 未改即綠；components/scoreboard 21 檔 69 個 it 全綠；tsc exit 0；ESLint 0 errors／0 warnings）
- [x] 5.3 REFACTOR：更新 `OrientationHint.tsx` 的 props 說明，與 `visible` 寫法一致（結果：focusMode 的說明以行尾註解寫在 visible 之後，隨 5.2 一併提交；沒有壞味道，skipped）

## 6. 註解、文件與 E2E（B 組）
Depends on: §5

- [x] 6.1 E2E 驗收（合併前 gate）：依 test-plan「E2E 內容」新增 5 個 test，不執行（結果：--list 由 1271／70 檔增為 1292／71 檔，＋21／＋1；tsc exit 0；三個改動檔 ESLint 0 errors／0 warnings；測試本身未執行，由 7.4 驗收）：
  - 新增 `tests/e2e/specs/dialog-small-viewport.spec.ts`：「手機橫放時可捲動新增參賽者對話框並送出」「直向小螢幕的對話框疊在導覽列之上且關閉鈕容易點中」「刪除名單最後一位後焦點在名單標題且頁面不跳到頂端」
  - `tests/e2e/specs/scoreboard.spec.ts` 新增「直向專注模式可以關閉轉向提示」；進頁前先讓 `document.fullscreenEnabled` 回傳 `false`，否則 Firefox 必定失敗（design Context 12）
  - `tests/e2e/i18n/dialog-close.spec.ts` 新增「英文新增參賽者對話框在 375x667 疊在導覽列之上」

  驗收：`playwright test --list` 比 1.1 多 21 個 test、1 個檔；tsc exit 0；ESLint 0 errors
- [x] 6.2 註解：依 design D7 的表格把 7 處註解的 `z-50` 改為 `z-[130]`，不動斷言。驗收：`components/sync`、`components/scoreboard` 全綠；三個測試檔的 `git diff` 只有註解行。commit `docs:`（結果：7 處皆只改數字；components/sync 與 components/scoreboard 共 25 檔 74 個 it 全綠；三個測試檔的 diff 各只有 1 行註解）
- [x] 6.3 文件：依 design D7 修改 `CLAUDE.md` 兩處。commit `docs:`（結果：依 design D7 改兩處）
- [x] 6.4 驗收（指令）：以 1.2 的 `git grep` 重查，只剩 `components/tour/` 的 2 行（導覽動畫自己的元素，與對話框無關）（結果：只剩 TourProgressRail.tsx:55、TourSkipButton.tsx:22 兩行）

## 6A. 第 1 輪審查意見

- [x] 6A.1 RED：`PlayerForm.test.tsx` 新增「送出後驗證失敗時焦點移到錯誤訊息，再次送出亦同」（結果：1 failed／9 passed，焦點仍在送出鈕）
- [x] 6A.2 GREEN：`PlayerForm.tsx` 驗證失敗後把焦點移到錯誤訊息；橫放 E2E 補空白送出後看得到錯誤（結果：10 passed；tsc、ESLint exit 0）

- [x] 6A.3 E2E 量測：合併前 gate 的 `i18n` 有 1 個失敗（`Close (30 > 16)`），依 design「授權修改的既有測試」調整 `matchmaker-play.spec.ts`。驗收：該 test 通過（結果：先只移除偽元素即由失敗轉為通過，確認成因；matchmaker-play、matchmaker-data、dialog-close 共 17 passed）

## 7. 驗收（coordinator）
Depends on: §6

- [x] 7.1 驗收（指令）：`~/pickball-e2e-resume/accept.sh fix-mobile-blocked-controls offline`（在複本跑 tsc、lint、單元、離線 build 與本 change 的 validate；腳本自行管理鎖）。tsc 三段皆 0；lint 的 errors 與 warnings 不多於 1.1；前端單元測試全綠，比 1.1 多 5 個檔、15 個 it；build 成功；`openspec validate fix-mobile-blocked-controls --strict` 0 ERROR，WARNING 恰為三個 MODIFIED 沿用原文的「Requirement 過長」（指令因此 exit 1，屬預期）（結果：四個 change 依序相疊，在最末的 23a8d854 一次驗收：tsc／core／hono 皆 0；lint 0 errors、2 warnings（與起點相同）；前端 341 檔 1928 it、後端 34 檔 271、核心 17 檔 53 全部通過；離線 build 成功）
- [x] 7.2 驗收（指令）：`git diff pre-develop --stat` 恰為 proposal Impact 的檔案與本 change 文件；delta 中新增的測試名稱以 `git grep -cF` 各在對應檔案恰一次（結果：改動的程式檔都在本 change 文件內；delta 列出的測試名稱都在對應檔案）
- [x] 7.3 Final Code Review 與 `/opsx:verify`：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：獨立審查的意見全部處理或記錄理由；對照規格、tasks 與 design 沒有剩餘項目）
- [x] 7.4 E2E gate：coordinator 執行 `~/pickball-e2e-resume/gate-copy.sh change/fix-mobile-blocked-controls fix-mobile-blocked-controls`（在複本以 `gate.sh` 分批跑全部 project）。新增的 test 在各自的 project 通過；共用元件影響全站，`player-roster`、`roll-call`、`scoreboard`、`scoreboard-binding`、`new-session`、`match-stage`、`dialog-close`、`live-board`、`recording` 的既有 spec 都要通過。失敗先判斷是否為產品錯誤，疑似負載者單獨重跑並記錄（結果：同樣在 23a8d854 跑完整 E2E：recording 17、i18n 91、user-data 61、chromium 225、mobile-chrome 222、mobile-safari 212 全部通過；firefox 204 過 8 失敗、webkit 211 過 1 失敗，當時電腦負載 20～30，單獨重跑 firefox 8/8、webkit 該條連跑 5 次全過，判定為負載逾時；404 類 17 過 1 失敗（/foo.txt 在 next dev 回 500，main 也有的既有問題，正式建置實測為 404））
- [x] 7.5 preview：7.1 完成後執行 `~/pickball-e2e-resume/preview.sh start`；`/`、`/en`、`/matchmaker/players`、`/scoreboard` 皆 200；以 667×375、375×553、1280×800 目視新增、編輯、刪除、貼上接龍、比賽結束與重置對話框的中英文版，以 375×667 目視專注模式的提示橫幅，並確認比賽結束對話框疊在錄影懸浮框之上；結束後 `preview.sh stop`（結果：23a8d854 的正式建置以 preview 確認，主要頁面皆 200，/foo.txt、/foo.xml 等為 404；667×375、375×553 的新增參賽者對話框（含錯誤訊息）中英皆可捲動、按鈕完整）
- [x] 7.6 合併與封存：以驗收結果執行 `~/pickball-e2e-resume/land.sh fix-mobile-blocked-controls "手機上對話框與專注模式的按鈕都按得到"`，封存後的 ERROR 與 WARNING 不多於封存前、沒有重複標題，再執行 `land.sh --finish fix-mobile-blocked-controls`。只合併進本機 `pre-develop`，不 push。沒有新術語要追加（結果：以 --no-ff 合併並封存到本機 pre-develop，未 push）
- [x] 7.7 回報使用者：專注模式保留轉向提示的原因與替代方案（design Open Questions 1）；手機螢幕鍵盤開啟時的對話框沒有在真機驗證（結果：列入本次工作的最終回報）
