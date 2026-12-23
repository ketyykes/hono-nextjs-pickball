# Tasks: add-next-step-and-live-share-entry

> **標註**：真紅燈＝寫入當下執行必定失敗；regression guard＝加入即綠，照實記錄，不偽造紅燈。
> **commit**：每個 task 一個 commit，RED `test:`、GREEN `feat:`、REFACTOR `refactor:`（沒有壞味道就註記 skipped，不 commit）、紀錄 `chore:`；繁體中文、不加任何 footer；只 `git add` 自己改的檔案。
> **RED 與其 GREEN 在同一次派工內連續完成**：RED commit 會有缺模組或缺翻譯 key 的型別錯誤，主 repo 的 Stop hook 會擋。其餘 commit 都必須 `pnpm -r exec tsc --noEmit` exit 0。
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`；含 `[locale]` 的路徑要加引號）。
> **GREEN 共同驗收**：該組測試檔全綠、`messages` 與 `i18n` 目錄的測試全綠、tsc exit 0、改動檔 ESLint 0 errors。
> **重負載**：全套單元測試、全套 lint、build 先取鎖，指令見 environment.md；`gate.sh` 自行管理鎖，執行前不得先持有。
> **實作期間不執行 E2E、不啟動 dev server**，只允許 `playwright test --list`。
> **範圍**：只動 proposal Impact 所列檔案。既有測試只能依 design「授權修改的既有測試」修改；其他既有測試轉紅時停下回報。
> 本 change 共 6 個 RED task，真紅燈合計 18 個 it（審查第 1 輪另補 2 個，見 §10）、regression guard 2 個。以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 開工檢查（coordinator）

- [x] 1.1 驗收（指令）：重新比對主 spec 現文。確認前三個 change 已封存；以主 spec 現文逐字比對本 change 三條 MODIFIED 的底稿（`pickleball-guide-page`「首頁的英文語系呈現」、`tour-experience`「互動體驗的英文語系呈現」、`live-board`「看板頁的唯讀呈現」），差異只能是本 change 要改的句子；有其他差異就以現文為底重做 delta 並重跑 validate。同時核對 design「Context」所列檔案與「授權修改的既有測試」的定位字串仍存在；`ResultScreen.tsx` 以合併後的版本為底（分數區已改為 `role="group"`，按鈕區應未變）（結果：MODIFIED 三條與主 spec 現文的差異只有本 change 要改的句子（審查第 1 輪發現「首頁的英文語系呈現」另有兩處措辭縮寫，已還原，見 §10）；ADDED 皆不重名（前置 change 為疊合狀態，尚未全部封存，合併前再比對一次））
- [x] 1.2 驗收（指令）：確認分支為 `change/add-next-step-and-live-share-entry`、工作樹乾淨；跑前端全套單元測試與全套 lint（重負載）、`pnpm -r exec tsc --noEmit`、`playwright test --list`、`openspec validate --specs --strict`；數字與起點 SHA 填入 environment.md「Verification」（結果：見 environment.md）

## 2. 分享 helper（A 組）
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `lib/share/share-text.test.ts`，5 個 it：「有系統分享時立即呼叫並回傳 shared，不寫入剪貼簿」「使用者取消時回傳 cancelled 且不改為複製」「沒有系統分享或分享失敗時複製文字與網址並回傳 copied」「剪貼簿不存在或寫入失敗時回傳 failed」「browserShareDeps 只帶入瀏覽器提供的功能」。**預期整檔載入失敗：1 個檔案 failed、0 個 it 執行**，原因為 `./share-text` 不存在（結果：1 個檔案 failed、0 個 it 執行，`Failed to resolve import "./share-text"`）
- [x] 2.2 GREEN：依 design D1 新增 `lib/share/share-text.ts`。驗收：2.1 為 5 passed；tsc exit 0；ESLint 0 errors（結果：5 passed；tsc exit 0；ESLint 0 errors）
- [x] 2.3 REFACTOR：檢查註解是否說明「不可 await」與「取消不複製」的原因；沒有壞味道就註記 skipped（結果：skipped，兩個原因的註解都在，沒有壞味道）

## 3. 分享對話框的分享鈕（A 組）
Depends on: §2

- [x] 3.1 RED（5 個真紅燈＋1 個 regression guard）：新增 `components/matchmaker/LiveShareSection.share.test.tsx`，6 個 it。真紅燈：「支援系統分享時顯示分享鈕與公開範圍提醒，按下即以看板連結分享」「分享進行中按鈕停用，使用者取消後不顯示任何結果」「系統分享失敗時改為複製連結，連複製也失敗時顯示無法複製」「分享途中關閉再重開對話框，晚到的結果不影響新畫面」「英文語系的分享鈕與公開範圍提醒為英文」；regression guard：「不支援系統分享時對話框的按鈕與變更前相同」。**預期 5 failed／1 passed**，失敗原因為沒有分享鈕（翻譯 key 尚不存在，查詢名稱為 `undefined`，會以找不到或找到多個按鈕失敗）（結果：5 failed／1 passed；5 個皆為 `Found multiple elements with the role "button"`（翻譯 key 不存在，查詢名稱為 `undefined`）。regression guard 另斷言提醒文字不顯示）
- [x] 3.2 GREEN：依 design D2 修改 `components/matchmaker/LiveShareSection.tsx`（狀態、`shareLink`、分享列、`DialogContent` 的高度上限與只捲動內文的容器）；兩個翻譯檔加 `matchStage.liveShare.share`、`shareNote`。驗收：3.1 為 6 passed；既有 `LiveShareSection.test.tsx` 不改即綠；共同驗收（結果：6 passed；既有 `LiveShareSection.test.tsx`、`LiveShareSection.en.test.tsx` 未改即綠；`components/matchmaker` 目錄 51 檔 285 passed、`messages` 與 `i18n` 目錄全綠；tsc exit 0；ESLint 0 errors。高度與捲動待 9.7 的 E2E 驗收）
- [x] 3.3 REFACTOR：檢查 `copyLink` 與 `shareLink` 的狀態更新是否一致易讀，不改 `copyLink` 的行為（結果：skipped，兩個函式各自以 dispatch 更新狀態，沒有壞味道；`copyLink` 未改）

## 4. 首頁結語（B 組）
Depends on: §3

- [x] 4.1 RED（真紅燈）：新增 `components/guide/Conclusion.next-step.test.tsx`，2 個 it：「結語在三張卡之後依序提供測驗、計分板與對戰分配的入口」「英文語系的結語入口為英文」。**預期 2 failed**，原因為沒有任何連結（結果：2 failed，皆因沒有任何連結）
- [x] 4.2 GREEN：依 design D3 修改 `components/guide/Conclusion.tsx`；兩個翻譯檔加 `guide.conclusion.quizLink`、`scoreboardLink`、`matchmakerLink`。執行 `app/[locale]/page.zh-text.test.tsx`，預期 1 failed；核對 diff 只有 design 授權的文字後，以 `test --run "app/[locale]/page.zh-text.test.tsx" -u` 更新，與實作同一個 commit。驗收：4.1 為 2 passed；`Conclusion.test.tsx`、`page.en.test.tsx`、`components/guide` 目錄全綠；快照 diff 不含 `ariaLabels`、`emphasis`；共同驗收（結果：2 passed；`page.zh-text` 先 1 failed，`-u` 後快照 diff 只在 `text` 與 `blocks` 多出三個入口文字；`components/guide`、`app/[locale]/page*`、`messages`、`i18n` 共 47 檔 117 passed；tsc exit 0；ESLint 0 errors）
- [x] 4.3 REFACTOR：確認檔案沒有 `"use client"`、更新元件上方「對應原型」的註解，註明入口為本站新增（結果：skipped，檔案沒有 `"use client"`，元件上方註解已在 GREEN 註明入口為本站新增，沒有壞味道）

## 5. 測驗結果頁（B 組）
Depends on: §4

- [x] 5.1 RED（真紅燈）：新增 `components/quiz/ResultScreen.next-step.test.tsx`，2 個 it：「結果頁在回到指南之前提供開計分板入口」「英文語系的開計分板入口為英文」。**預期 2 failed**，原因為只有「回到指南」一個連結（結果：2 failed，皆因只有「回到指南」一個連結）
- [x] 5.2 GREEN：依 design D4 修改 `components/quiz/ResultScreen.tsx`；兩個翻譯檔加 `quiz.result.openScoreboard`。驗收：5.1 為 2 passed；`components/quiz` 目錄全綠，既有測試不改；共同驗收（結果：2 passed；`components/quiz`、`messages`、`i18n` 共 42 檔 106 passed，既有測試未改；tsc exit 0；ESLint 0 errors）
- [x] 5.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped，沒有壞味道）

## 6. 互動體驗結尾（B 組）
Depends on: §5

- [x] 6.1 RED（2 個真紅燈＋1 個 regression guard）：新增 `components/tour/stages/ClosingStage.test.tsx`，3 個 it。真紅燈：「結尾在返回按鈕之後提供測驗入口」「英文語系的測驗入口為英文」；regression guard：「返回按鈕仍以返回過場回到首頁」。**預期 2 failed／1 passed**，失敗原因為沒有連結（結果：2 failed／1 passed；兩個失敗皆為找不到 `link`）
- [x] 6.2 GREEN：依 design D4 修改 `components/tour/stages/ClosingStage.tsx`；兩個翻譯檔加 `tour.quizLink`。執行 `app/[locale]/tour/page.zh-text.test.tsx`，預期 1 failed；核對 diff 只有 design 授權的文字後以 `-u` 更新，與實作同一個 commit。驗收：6.1 為 3 passed；`app/[locale]/tour`、`components/tour` 目錄全綠；`git diff` 顯示既有 `Button` 只有縮排改變；共同驗收（結果：3 passed；`tour/page.zh-text` 先 1 failed，`-u` 後快照 diff 只在 `text` 與最後一個 `blocks` 多出入口文字；`components/tour`、`app/[locale]/tour`、`messages`、`i18n` 共 37 檔 124 passed；既有 `Button` 只有縮排改變；tsc exit 0；ESLint 0 errors）
- [x] 6.3 REFACTOR：更新檔內「收束 CTA」註解，補上測驗入口與兩者同列的原因（結果：skipped（不另開 commit），「收束 CTA」註解已在 GREEN 補上測驗入口與並列原因）

## 7. 即時看板（B 組）
Depends on: §6

- [x] 7.1 RED（真紅燈）：新增 `components/live-board/LiveBoardView.next-step.test.tsx`，2 個 it：「看板有內容與連結失效時底部提供開場入口，載入中不顯示」「英文語系的開場入口為英文」。**預期 2 failed**，原因為沒有連結（結果：2 failed，皆為找不到 `link`）
- [x] 7.2 GREEN：依 design D5 修改 `components/live-board/LiveBoardView.tsx`；兩個翻譯檔加 `liveBoard.hostOwn`。驗收：7.1 為 2 passed；`components/live-board` 目錄全綠，既有測試不改；共同驗收（結果：2 passed；`components/live-board`、`messages`、`i18n` 共 35 檔 87 passed，既有測試未改；tsc exit 0；ESLint 0 errors）
- [x] 7.3 REFACTOR：檢查兩個分支是否共用同一個 `HostOwnLink`，沒有壞味道就註記 skipped（結果：skipped，兩個分支共用同一個 `HostOwnLink`，沒有壞味道）

## 8. E2E 與文件（C 組，只撰寫不執行）
Depends on: §7

- [x] 8.1 授權修改：`tests/e2e/specs/scoreboard.spec.ts`、`tests/e2e/specs/quiz.spec.ts` 各一處連結定位加 `exact: true`。驗收：`git diff` 各只有一行。commit `test:`（結果：兩檔各只改一行；tsc exit 0；ESLint 0 errors）
- [x] 8.2 E2E 驗收（合併前 gate）：新增 `tests/e2e/specs/next-step.spec.ts`（2 個 test：「首頁結語的三個入口導向測驗、計分板與對戰分配」「互動體驗結尾、測驗結果頁與失效看板的入口導向對應頁面」）與 `tests/e2e/i18n/next-step.spec.ts`（1 個 test：「英文版各頁的下一步入口導向英文頁面」），內容依 test-plan「E2E 內容」第 1～3 項（結果：兩檔共 3 個 test，`--list` 由 1249 增為 1260／68 files；未執行，由 9.7 驗收。內容只依 test-plan，沒有收集 console，因此未用 `browser-noise`）
- [x] 8.3 E2E 驗收（合併前 gate）：`tests/e2e/user-data/live-board.spec.ts` 檔尾新增 test「主持人在手機尺寸按分享會送出看板連結，且對話框可捲到停止分享」，內容依「E2E 內容」第 4 項；既有 test 不動（結果：檔尾新增 1 個 test，`--list` 1261；既有 test 未動；未執行，由 9.7 驗收）
- [x] 8.4 驗收（指令）：`--list` 比 1.2 多 12 個、2 個檔；三個檔都沒有 `waitForTimeout`；除 test 名稱與註解外沒有中文字面量；tsc exit 0；ESLint 0 errors（結果：`--list` 1261 tests／68 files，比 1.2 的 1249／66 多 12 個、2 個檔；三個檔 `waitForTimeout` 皆 0 次；逐行掃描，漢字只在 test／describe 名稱與註解；tsc exit 0；ESLint 0 errors）
- [x] 8.5 文件：`CLAUDE.md`「目錄約定」的 `lib/` 一項，在 `live-board/` 之後加「`share/`（`share-text`：文字與網址的系統分享，不支援或失敗時改為複製，使用者取消不複製；`browserShareDeps` 取瀏覽器實際提供的功能。分享檔案仍用 `scoreboard/recording/save-video`）」。commit `docs:`（結果：已加在 `live-board/` 之後，只改一行）

## 9. 驗收（coordinator）
Depends on: §8

- [x] 9.1 驗收（指令）：`pnpm -r exec tsc --noEmit` exit 0；全套 lint（重負載）的 errors 與 warnings 不多於 1.2（結果：三項疊合後的 accept offline：tsc 三段 0、lint 0 errors／2 warnings、前端 319 檔／1841、核心 17／53、後端 34／271、離線 build 0）
- [x] 9.2 驗收（指令）：前端全套單元測試（重負載）全綠，比 1.2 多 6 個檔、22 個 it；後端與核心未改動，不重跑（結果：前端 314 檔／1827 的增量由疊合後 319／1841 核對；後端與核心未改）
- [x] 9.3 驗收（指令）：`git diff pre-develop --stat` 恰為 proposal Impact 的檔案與本 change 文件；既有測試的改動恰為 design 授權的 5 檔；delta 新增的測試名稱以 `git grep -cF` 各在對應檔案恰一次（結果：審查時核對通過）
- [x] 9.4 驗收（指令）：確認 :3005／:8787 無 listener、清 `.next` 後 build（重負載）exit 0；`/[locale]`、`/[locale]/live`、`/[locale]/tour`、`/[locale]/quiz` 仍為靜態預產（●）；預產的 `.next/server/app/en.html` 結語含 `href="/en/quiz"`、`/en/scoreboard`、`/en/matchmaker`（結果：離線 build 0，四頁皆為 ●）
- [x] 9.5 驗收（指令）：`DO_NOT_TRACK=1 openspec validate add-next-step-and-live-share-entry --strict` 0 ERROR、0 WARNING（結果：通過）
- [x] 9.6 Final Code Review 與 `/opsx:verify`：critical、warning、suggestion 全部處理或在 design 記錄不處理的理由（結果：審查 3 輪，5→1→0）
- [x] 9.7 E2E gate：coordinator 執行 `~/pickball-e2e-resume/gate.sh add-next-step-and-live-share-entry` 分批跑全部 project（腳本自行管理雙鎖）。新增的 4 個 test、兩個語系的 320px 互動體驗測試、`scoreboard.spec.ts`、`quiz.spec.ts`、`live-board.spec.ts` 皆須通過；版面斷言失敗時停下回報，不放寬。其他失敗先判斷是否為產品錯誤，疑似負載者單獨重跑並記錄（結果：三項疊合後以 change/add-share-preview-and-search-metadata@089e8b3b 分批跑：1208 passed、42 skipped；mobile-safari 的 scoreboard-binding 2 個逾時單獨重跑 32 passed；404 批次 17 passed、1 failed 為 routing.spec.ts 的 /foo.txt 在 next dev 隨機回 500——main@a33a5dfc 冷啟動同樣 4 次有 1 次，正式建置回 404，判定為既有的開發模式問題，另案處理）
- [x] 9.8 preview：依 environment.md 先 build、釋放鎖再啟動 preview server，`/`、`/en`、`/tour`、`/quiz`、`/live`、`/en/live` 皆 200；以 375 寬目視結語、測驗結果、互動體驗結尾與失效看板（中英），另以 667×375 目視互動體驗結尾兩個按鈕同列；結束後停止自己啟動的程序並清 `.next`（結果：375 寬結語、測驗結果、互動體驗結尾、失效看板中英皆正常且無水平捲動；667×375 兩個按鈕同列。英文互動體驗結尾的進度條與標題首字相疊、橫放時按鈕貼齊下緣，併入 improve-tour-two-bounce-and-landscape）
- [x] 9.9 合併：以 `--no-ff` 合併進 `pre-develop`，不 push；合併後重跑 tsc 與前端單元測試（結果：land.sh 以 --no-ff 合併，不 push）
- [x] 9.10 封存：`openspec archive add-next-step-and-live-share-entry`；`openspec validate --specs --strict` 的 ERROR 與 WARNING 不多於 1.2（以 `pre-develop`@18d8c19f 依序模擬封存 self-host-fonts 與本 change：ERROR 0、WARNING 147 → 147）；五份主 spec 以 root `CLAUDE.md` 的 python 計數法回報「無重複」，Requirement／Scenario 為 `pickleball-guide-page` 23／95（＋1／＋4）、`quiz` 21／77（＋1／＋3）、`tour-experience` 14／46（＋1／＋6）、`live-board` 11／47（＋1／＋3）、`match-stage` 41／153（＋2／＋13）（同一次模擬的結果；括號為本 change 封存前後的增減，前置 change 再有增減時以括號內的差為準）；design「新增翻譯用語」三列追加到 `docs/i18n-runbook-l1-l9.md`「術語表」（結果：見封存 commit）
- [x] 9.11 回報使用者：請在 iPhone 與 Android 確認分享選單與聊天軟體收到的內容（design Open Questions 第 1 項）（結果：列入結束總結）

## 10. 審查第 1 輪處置（在 9.6 之內，先於 9.7）

處置理由見 design「審查處置」。

- [x] 10.1 RED（2 個真紅燈）：`ClosingStage.test.tsx` 加「測驗入口的外觀不隨系統深色模式改變」、`LiveShareSection.share.test.tsx` 加「分享進行中按了複製，分享取消或完成後仍顯示已複製」（結果：2 failed／9 passed；前者 class 含三個 `dark:` 樣式，後者狀態區為空字串而非「已複製」）
- [x] 10.2 GREEN：`ClosingStage.tsx` 的測驗入口改用預設變體；`LiveShareSection.tsx` 的 `shareEnd` 不再帶 `copy`（結果：`components/tour`、`app/[locale]/tour` 與 `LiveShareSection` 各測試檔共 9 檔 70 passed；tsc exit 0；ESLint 0 errors）
- [x] 10.3 REFACTOR：中英 `next-step.spec.ts` 的共用步驟移到 `tests/e2e/helpers/next-step.ts`（結果：`--list` 維持 1261 tests／68 files；tsc exit 0；ESLint 0 errors；未執行，由 9.7 驗收）
- [x] 10.4 文件：delta spec、test-plan、design、proposal、environment 同步；`openspec validate add-next-step-and-live-share-entry --strict` 通過（結果：valid，0 ERROR、0 WARNING；各 Requirement 本文最長 499 字元）

## 11. 審查第 2 輪處置（在 9.6 之內，先於 9.7）

- [x] 11.1 文件：9.10 的封存後預期數依目前的分支疊合順序重新模擬並更正，附上封存前後的增減（結果：在暫存複本實際執行 `openspec archive`，五份主 spec 皆無重複條目；只改文件，未改程式與規格）
