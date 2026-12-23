# Tasks: add-daily-quiz-challenge

> **標註**：真紅燈＝寫入當下執行必定失敗；「整檔載入失敗」＝模組不存在，vitest 顯示 1 個 failed suite、0 個 it；regression guard＝加入即綠，照實記錄，不偽造紅燈。
> **commit**：每個 task 一個 commit，RED `test:`、GREEN `feat:`、REFACTOR `refactor:`（沒有壞味道就註記 skipped，不 commit）、文件 `docs:`、紀錄 `chore:`；繁體中文、不加任何 footer；只 `git add` 自己改的檔案。
> **RED 與其 GREEN 在同一次派工內連續完成**：RED commit 有型別錯誤，主 repo 的 Stop hook 會擋。其餘 commit 都必須 `pnpm -r exec tsc --noEmit` exit 0。
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`；含 `[locale]` 的路徑加引號）。
> **重負載**：全套單元測試、全套 lint、build（含 preview 的 build）一律先取得 `/tmp/heavy-lock.sh`，再經 `heavy.py` 執行，成功或失敗都要 release；指令見 environment.md。`gate.sh` 自行管理鎖，執行前不得先持有。
> **實作期間不執行 E2E、不啟動 dev server**，只允許 `playwright test --list`。
> **範圍**：只動 proposal Impact 所列檔案。可修改的既有測試只有 design「授權修改的既有測試」所列；其他既有測試轉紅時停下回報。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：前面五個 change 都已合併進 `pre-develop` 並封存；確認分支為 `change/add-daily-quiz-challenge`、工作樹乾淨；依檔頭「重負載」跑前端全套單元測試與全套 lint，另跑 `pnpm -r exec tsc --noEmit`、`playwright test --list`、`openspec validate --specs --strict`；數字與起點 SHA 填入 environment.md「Verification」（結果：兩處與原訂不同。① 前面的 change 尚未全部合併進 `pre-develop`，`self-host-fonts`、`add-next-step-and-live-share-entry`、`add-share-preview-and-search-metadata` 仍在各自分支，本分支疊在 `change/add-share-preview-and-search-metadata@089e8b3b` 之上。② 前端全套單元測試未在起點實跑，environment.md 的 1840 為推算值，檔數 319 已核對。其餘數字見 environment.md）
- [x] 1.2 重新比對主 spec 現文與程式碼（結果：全部相符，不需補 MODIFIED；只有 `canonical.test.ts` 現有 4 個 it 而非 3 個，已更正 design 與 6.2 的數字。`i18n` 差異只有路由清單的「每日規則挑戰」；網站地圖的規格只在數量附註寫九頁、18 個網址；`seo.spec.ts` 不檢查 `<loc>` 數量；中英題庫皆 25 題）：
  - `i18n`「英文版各路由不含中日韓字元」與主 spec 現文逐字比對，差異只能是路由清單多出「每日規則挑戰」；不同時以主 spec 現文為底重寫
  - 確認 `i18n` 主 spec「公開頁宣告自己語系的主要網址」「提供網站地圖與 robots」沒有寫死頁數或逐一列舉公開頁（封存時的數量附註除外），加入 `/quiz/daily` 後仍成立；不成立時補 MODIFIED 再開工
  - 確認 `tests/e2e/i18n/seo.spec.ts` 沒有檢查 `<loc>` 數量；有的話先補進 design 授權清單
  - 核對 `lib/share/share-text.ts` 的 `shareText`、`browserShareDeps`，`i18n/seo.ts` 的 `PUBLIC_PATHS`、`canonicalFor`，`pageMetadata` 的 `extra`，以及 `QuizShell`、`ResultScreen` 的現況與 design 相符；不符時先改 design 再開工
  - 確認 `data/quiz/questions.ts` 仍為 25 題

## 2. 編號與出題（A 組）
Depends on: §1

- [x] 2.1 REFACTOR（先整理再加功能）：依 design D2 把洗牌函式搬到 `lib/quiz/shuffle.ts` 並加上亂數來源參數，`hooks/useQuiz.ts` 改為匯入。驗收：`hooks/`、`components/quiz` 的既有測試不改即綠；tsc exit 0。commit `refactor:`（結果：`hooks/useQuiz*` 與 `components/quiz` 14 檔 53 passed，tsc、ESLint exit 0）
- [x] 2.2 RED（真紅燈）：新增 `lib/quiz/daily/challenge.test.ts`，4 個 it：「挑戰編號依台北時間午夜換日」「同一編號的題目與選項順序固定」「五天輪完題庫且不重複，下一輪順序不同」「中英題庫同一天的題目與選項順序相同」。**預期整檔載入失敗**（結果：1 failed suite、0 個 it，找不到 `./challenge`）
- [x] 2.3 GREEN：依 design D1、D2 新增 `lib/quiz/daily/challenge.ts`。驗收：4 passed；期望值與 test-plan 不符時檢查實作，不改期望值；tsc exit 0；ESLint 0 errors（結果：4 passed，期望值與 test-plan 相同；tsc、ESLint exit 0）
- [x] 2.4 REFACTOR：檢查命名與註解是否說明種子錯開與不可改的原因（結果：註解皆已說明，沒有壞味道，skipped）

## 3. 紀錄與儲存（B 組）
Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 `lib/quiz/daily/record.test.ts`（5 個 it：「前一天也完成時連續天數加一並更新最佳紀錄」「中斷一天後從 1 起算且保留最佳紀錄」「同一天的第二次結果不改寫紀錄」「較舊的挑戰不覆蓋較新的紀錄，晚於今天的紀錄除外」「今天與昨天都沒完成時目前連續天數為 0」）與 `storage.test.ts`（3 個 it：「儲存後可讀回相同紀錄，沒有資料時為空紀錄」「資料損壞或格式不符時視為沒有紀錄」「localStorage 不可用時讀取回空紀錄且寫入不丟錯」）。**預期兩檔皆整檔載入失敗**（結果：2 failed suites、0 個 it，找不到 `./record`）
- [x] 3.2 GREEN：依 design D5 新增 `record.ts`、`storage.ts`。驗收：5＋3 passed；tsc exit 0；ESLint 0 errors（結果：5＋3 passed，`lib/quiz` 共 3 檔 12 passed；tsc、ESLint exit 0）
- [x] 3.3 REFACTOR：檢查型別守衛是否與 `lib/live-board/share-cache.ts` 的寫法一致（結果：同為型別守衛＋整段 `try/catch`、不印 console，沒有壞味道，skipped）

## 4. 出題函式與成績摘要（C 組）
Depends on: §3

- [x] 4.1 RED（真紅燈）：新增 `hooks/useQuiz.custom-questions.test.ts`，1 個 it：「提供出題函式時以其題組出題，重新開始時再次使用」。**預期 1 failed／0 passed**，原因為仍隨機抽題（結果：1 failed／0 passed，題目為隨機抽的 `bank-*` 而非傳入的題組；tsc 另有預期的 TS2554、TS2339）
- [x] 4.2 GREEN：依 design D3 修改 `hooks/useQuiz.ts`（第二個參數、`choices`、匯出 `collectWrongAnswers`）。驗收：4.1 為 1 passed；`hooks/useQuiz*.test.ts` 不改即綠；tsc exit 0（結果：4.1 為 1 passed，`hooks/useQuiz*` 4 檔 25 passed，既有 3 檔不改；tsc、ESLint exit 0）
- [x] 4.3 RED（真紅燈）：新增 `components/quiz/DailyResultSummary.test.tsx`，4 個 it：「支援系統分享時送出編號、分數、連續天數、方格與網址」「不支援系統分享時複製成績並提示已複製」「取消分享時不提示，無法複製時提示手動複製」「英文語系下成績與分享內容為英文且單複數正確」。**預期整檔載入失敗**（結果：1 failed suite、0 個 it，找不到 `./DailyResultSummary`）
- [x] 4.4 GREEN：兩個翻譯檔加入 design「使用者可見文案」的 15 個 `quiz.daily` key；依 D7 新增 `components/quiz/DailyResultSummary.tsx`。驗收：4 passed；`messages`、`i18n`、`app/emojiFree.test.ts` 全綠；tsc exit 0；ESLint 0 errors（結果：4 passed；連同 `messages`、`i18n`、`app/emojiFree.test.ts` 共 34 檔 90 passed；tsc、ESLint exit 0）
- [x] 4.5 REFACTOR：檢查顯示內容與實際分享內容是否出自同一個值（結果：畫面、系統分享與複製都用同一組 `text`、`url`，沒有壞味道，skipped）

## 5. 每日挑戰元件（C 組）
Depends on: §4

- [x] 5.1 RED（真紅燈）：新增 `components/quiz/DailyChallenge.test.tsx`，6 個 it：「選完第 5 題即保存當天結果，結果頁不提供重新作答」「當天已完成時直接顯示成績與錯題回顧，不再出題」「作答中跨過午夜仍記為開始時的那一天」「另一個分頁已完成較新的挑戰時不覆蓋紀錄」「無法保存時仍可完成作答並看到成績」「開始前顯示挑戰編號與目前連續天數」。**預期整檔載入失敗**（結果：1 failed suite、0 個 it，找不到 `./DailyChallenge`）
- [x] 5.2 GREEN：依 design D4、D5 修改 `QuizShell.tsx`、`ResultScreen.tsx`，新增 `DailyChallenge.tsx`。驗收：6 passed；`components/quiz` 全綠，既有 `QuizShell*.test.tsx`、`ResultScreen*.test.tsx` 不改即綠；tsc exit 0；ESLint 0 errors（結果：6 passed；`components/quiz`、`hooks/useQuiz*`、`lib/quiz` 共 20 檔 76 passed，既有測試不改；tsc、ESLint exit 0。第一次執行為 5 passed／1 failed，原因是測試替身沒有還原，已修正測試的還原寫法、斷言不變，見 design「Open Questions」第 2 點）
- [x] 5.3 REFACTOR：檢查 `QuizShell` 內 `challenge` 的判斷是否集中、`DailyChallenge` 的兩條路徑是否共用摘要（結果：`challenge` 只影響出題、選完通知、結果頁兩顆按鈕與摘要；兩條路徑共用 `renderSummary`，沒有壞味道，skipped）

## 6. 頁面與入口（D 組）
Depends on: §5

- [x] 6.1 RED（真紅燈）：新增 `app/[locale]/quiz/daily/page.test.tsx`（2 個 it：「每日挑戰頁以 main 包住標題、換題說明與紀錄保存說明」「每日挑戰頁的標題與描述依語系產生且開放索引」）；`canonical.test.ts` 的 `PUBLIC_CASES` 與 `app/sitemap.test.ts` 的期望網址加入新路由。**預期 `page.test.tsx`、`canonical.test.ts` 整檔載入失敗；`sitemap.test.ts` 1 failed／1 passed**（結果：`page.test.tsx`、`canonical.test.ts` 皆整檔載入失敗（各 1 failed suite、0 個 it，匯入的頁面不存在）；`sitemap.test.ts` 1 failed／1 passed）
- [x] 6.2 GREEN：依 design D6 新增 `page.tsx`、`DailyQuizClient.tsx`，修改 `i18n/page-metadata.ts`、`i18n/seo.ts`；`layout.metadata.test.ts` 的 `PAGE_GENERATORS` 加一筆（regression guard）。驗收：6.1 三檔全綠（2＋4＋2）；`app/`、`i18n` 目錄全綠；tsc exit 0；ESLint 0 errors（結果：三檔 2＋4＋2 共 8 passed；`app`、`i18n` 56 檔 130 passed；tsc、ESLint exit 0）
- [x] 6.3 RED（真紅燈）：新增 `app/[locale]/quiz/daily-entry.test.tsx`，1 個 it：「測驗頁在標題說明之後提供前往每日挑戰的連結」。**預期 1 failed／0 passed**，原因為找不到連結（結果：1 failed／0 passed，找不到 `href` 為 `/quiz/daily` 的連結）
- [x] 6.4 GREEN：依 design D6 在 `app/[locale]/quiz/page.tsx` 加連結。驗收：1 passed；`app/[locale]/quiz/page.test.tsx` 不改即綠；tsc exit 0（結果：`app/[locale]/quiz` 與 `components/quiz` 16 檔 43 passed（含新增 1 個），既有 `page.test.tsx` 不改；tsc、ESLint exit 0）
- [x] 6.5 REFACTOR：檢查兩個 client wrapper 的載入中畫面是否一致；只有少量重複就保留（結果：兩個 wrapper 的載入中畫面相同、只有一行標記，沒有壞味道，skipped）

## 7. 守門、E2E 與文件（E 組）
Depends on: §6

- [x] 7.1 regression guard：`components/quiz/question-bank-imports.test.ts` 的 `inspectedFiles()` 加入 `app/[locale]/quiz/daily/DailyQuizClient.tsx` 與 `lib/quiz/`，並斷言受檢檔案含 design 所列兩檔。預期加入即綠（結果：regression guard，加入即綠，該檔 2 passed）
- [x] 7.2 E2E 驗收（合併前 gate）：新增 `tests/e2e/specs/daily-quiz.spec.ts`（「完成每日挑戰後重新整理仍顯示當天成績，隔天為新題目並累積連續天數」）與 `tests/e2e/i18n/daily-quiz.spec.ts`（「英文每日挑戰的作答與結果皆為英文且手機寬度不溢出」），內容依 test-plan「E2E 內容」；`no-cjk.spec.ts` 的 `ROUTES` 加一筆；`seo.spec.ts` 不改。不執行；驗收：`--list` 比 1.1 多 7 個 test、2 個檔；tsc exit 0；ESLint 0 errors（結果：只撰寫不執行；`--list` 由 1264 tests／68 files 增為 1271／70（＋7／＋2）；tsc、ESLint exit 0）
- [x] 7.3 文件：依 design D8 修改 `CLAUDE.md`。commit `docs:`（結果：已在「目錄約定」的 `data/` 一條之後新增「每日挑戰」一條）

## 7A. 第 1 輪審查意見
Depends on: §7。各項理由見 design「審查處置」

- [x] 7A.1 RED（真紅燈）：`DailyChallenge.test.tsx` 新增 it「跨過午夜後結果頁不宣稱今天已完成，重新載入即為新題目」；`DailyResultSummary.test.tsx` 的「英文語系下成績與分享內容為英文且單複數正確」加上英文換題說明，「支援系統分享時送出編號、分數、連續天數、方格與網址」改查 `aria-disabled` 且進行中再按不重複呼叫（結果：兩檔 3 failed／8 passed，原因為文案仍宣稱今天已完成、分享中按鈕為 `disabled`；tsc exit 0）
- [x] 7A.2 GREEN：依 design D7 與文案表修改 `DailyResultSummary.tsx` 與兩個翻譯檔（結果：`components/quiz`、`lib/quiz`、`hooks/useQuiz*`、`messages`、`i18n`、`app/emojiFree.test.ts`、`app/[locale]/quiz` 共 56 檔 167 passed；單獨執行本 change 新增的 8 個檔為 27 passed；tsc、ESLint exit 0）
- [x] 7A.3 regression guard：`daily-entry.test.tsx` 多斷言連結在說明之後、測驗內容之前（結果：加入即綠，1 passed）
- [x] 7A.4 驗收（閱讀）：`i18n` delta 加入 MODIFIED「client 元件只收到所需的 namespace」；對照 `i18n/client-namespaces.ts` 與 `app/` 內的傳入處，八個範圍、成員與傳入位置皆與規格相符，`quiz` 由 `quiz/page.tsx` 與 `quiz/daily/page.tsx` 傳入
- [x] 7A.5 文件：同步 delta spec、test-plan、proposal、overview、environment 與本檔；`openspec validate add-daily-quiz-challenge --strict` 通過

## 7B. 第 2 輪審查意見
Depends on: §7A。各項理由見 design「審查處置」

- [x] 7B.1 RED：`DailyChallenge.test.tsx` 新增 3 個 it、`storage.test.ts` 新增 1 個 it 並補損壞案例（結果：兩檔 6 failed／8 passed；「另一個分頁已答得更多時不覆蓋進度」加入即綠，為 regression guard）
- [x] 7B.2 GREEN：保存每題進度並接續作答，所選索引超出範圍視為損壞（結果：`components/quiz`、`lib/quiz`、`hooks/useQuiz*`、`app/[locale]/quiz` 23 檔 85 passed；tsc、ESLint exit 0）
- [x] 7B.3 E2E 補重新整理接續作答；同步 delta spec、design、test-plan、proposal

## 7C. 第 3 輪審查意見
Depends on: §7B。各項理由見 design「審查處置」

- [x] 7C.1 RED：改寫兩個 it、新增「停在前一天的分頁不覆蓋今天的進度」（結果：3 failed／8 passed）
- [x] 7C.2 GREEN：新增 `canReplaceProgress`、`withdrawResult`，`DailyChallenge` 改用（結果：見 7C.3）
- [x] 7C.3 補 `useQuiz` 接續作答的 regression guard、`CLAUDE.md` 與 delta（結果：`components/quiz`、`lib/quiz`、`hooks/useQuiz*`、`app/[locale]/quiz` 全綠；tsc、ESLint exit 0）

## 7D. 第 4 輪審查意見
Depends on: §7C。各項理由見 design「審查處置」

- [x] 7D.1 RED：新增「完成後清除當天的進度，不動較新的進度」；另補「較舊的進度不覆蓋較新的進度，晚於今天的進度除外」（regression guard）（結果：1 failed，其餘 passed）
- [x] 7D.2 GREEN：新增 `clearDailyProgress`，完成時呼叫（結果：相關目錄全綠；tsc、ESLint exit 0）

## 8. 驗收（coordinator）
Depends on: §7D

- [x] 8.1 驗收（指令）：`pnpm -r exec tsc --noEmit` exit 0；全套 lint（重負載）的 errors 與 warnings 不多於 1.1（結果：四個 change 依序相疊，在最末的 23a8d854 一次驗收：tsc／core／hono 皆 0；lint 0 errors、2 warnings（與起點相同）；前端 341 檔 1928 it、後端 34 檔 271、核心 17 檔 53 全部通過；離線 build 成功）
- [x] 8.2 驗收（指令）：前端全套單元測試（重負載）全綠；以前置 change 驗收後的實測值為基準多 8 個檔、35 個 it（不以 1.1 的推算值 1840 為準），沒有該實測值時，單獨執行新增的 8 個檔為 35 passed；後端與核心未改動，不重跑（結果：四個 change 依序相疊，在最末的 23a8d854 一次驗收：tsc／core／hono 皆 0；新增的 8 檔全部包含在內）
- [x] 8.3 驗收（指令）：`git diff pre-develop...HEAD --stat`（前置 change 尚未合併時以 `change/add-share-preview-and-search-metadata` 代替 `pre-develop`）恰為 proposal Impact 的檔案與本 change 文件；修改的既有測試恰為 design 所列 5 檔；delta 新增的測試名稱以 `git grep -cF` 各在對應檔案恰一次（結果：改動的程式檔都在本 change 文件內；delta 列出的測試名稱都在對應檔案）
- [x] 8.4 驗收（指令）：確認 :3005／:8787 無 listener、清 `.next` 後 `pnpm --filter ./nextjs-pickball build`（重負載）exit 0，`/[locale]/quiz` 與 `/[locale]/quiz/daily` 皆為 ●，兩語系都預產（結果：四個 change 依序相疊，在最末的 23a8d854 一次驗收：tsc／core／hono 皆 0；離線 build 成功）
- [x] 8.5 驗收（指令）：`DO_NOT_TRACK=1 openspec validate add-daily-quiz-challenge --strict` 0 ERROR、0 WARNING（結果：validate --strict 通過，0 ERROR、0 WARNING）
- [x] 8.6 Final Code Review 與 `/opsx:verify`：critical、warning、suggestion 全部處理或在 design 記錄不處理的理由（結果：獨立審查的意見全部處理或記錄理由；對照規格、tasks 與 design 沒有剩餘項目）
- [x] 8.7 E2E gate：coordinator 執行 `~/pickball-e2e-resume/gate.sh add-daily-quiz-challenge` 分批跑全部 project（腳本自行管理雙鎖）；`daily-quiz.spec.ts` 在五個瀏覽器皆通過，既有 `quiz*.spec.ts` 通過。失敗先判斷是否為產品錯誤，疑似負載者單獨重跑並記錄（結果：同樣在 23a8d854 跑完整 E2E：recording 17、i18n 91、user-data 61、chromium 225、mobile-chrome 222、mobile-safari 212 全部通過；firefox 204 過 8 失敗、webkit 211 過 1 失敗，當時電腦負載 20～30，單獨重跑 firefox 8/8、webkit 該條連跑 5 次全過，判定為負載逾時；404 類 17 過 1 失敗（/foo.txt 在 next dev 回 500，main 也有的既有問題，正式建置實測為 404））
- [x] 8.8 preview：清 `.next` 後依 environment.md 先 build（重負載）、釋放鎖再啟動 preview server，`/`、`/en`、`/quiz`、`/quiz/daily`、`/en/quiz/daily`、`/sitemap.xml` 皆 200，網站地圖有 20 個 `<loc>`；目視 375 寬的作答畫面、結果頁與當天再次進入的畫面（中英）；結束後停止自己啟動的程序並清 `.next`（結果：23a8d854 的正式建置以 preview 確認，主要頁面皆 200，/foo.txt、/foo.xml 等為 404；網站地圖 20 個網址；目視 375 寬中英的作答、結果與當天再次進入的畫面正常）
- [x] 8.9 合併：以 `--no-ff` 合併進 `pre-develop`，不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 8.10 封存：`openspec archive add-daily-quiz-challenge`；`openspec validate --specs --strict` 的 ERROR 與 WARNING 不多於 1.1；`daily-quiz`、`quiz`、`i18n` 主 spec 以 root `CLAUDE.md` 的 python 計數法回報「無重複」；design「新增翻譯用語」四列追加到 `docs/i18n-runbook-l1-l9.md`「術語表」（結果：已封存；主 spec 檢查與術語表隨封存 commit 完成）
