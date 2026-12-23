# Tasks: add-player-type-quiz

> **標註**：真紅燈＝寫入當下執行必定失敗；「整檔載入失敗」＝模組不存在，vitest 顯示 1 個 failed suite、0 個 it；regression guard＝加入即綠，照實記錄，不偽造紅燈。
> **commit**：每個 task 一個 commit，RED `test:`、GREEN `feat:`、REFACTOR `refactor:`（沒有壞味道就註記 skipped，不 commit）、文件 `docs:`、紀錄 `chore:`；繁體中文、不加任何 footer；只 `git add` 自己改的檔案。
> **RED 與其 GREEN 在同一次派工內連續完成**：RED commit 有型別錯誤，主 repo 的 Stop hook 會擋。其餘 commit 都必須 `pnpm -r exec tsc --noEmit` exit 0。
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`；含 `[locale]`、`[slug]` 的路徑加引號）。
> **重負載**：全套單元測試、全套 lint、build（含 preview 的 build）一律先取得 `/tmp/heavy-lock.sh`，再經 `heavy.py` 執行，成功或失敗都要 release；指令見 environment.md。`gate.sh` 自行管理鎖，執行前不得先持有。
> **實作期間不執行 E2E、不啟動 dev server**，只允許 `playwright test --list`。
> **範圍**：只動 proposal Impact 所列檔案。可修改的既有測試只有 design「授權修改的既有測試」所列；其他既有測試轉紅時停下回報。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：前面七個 change（到 `add-session-recap-image` 為止）都已合併進 `pre-develop` 並封存；確認分支為 `change/add-player-type-quiz`、工作樹乾淨；依檔頭「重負載」跑前端全套單元測試與全套 lint，另跑 `pnpm -r exec tsc --noEmit`、`playwright test --list`、`openspec validate --specs --strict`；數字與起點 SHA 填入 environment.md「Verification」（結果：見 environment.md；疊在前一個 change 之上，前置 change 尚未全部合併，基線為累加值）
- [x] 1.2 重新比對主 spec 現文與程式碼，不符時先改本 change 的文件再開工（結果：`add-daily-quiz-challenge` 尚未封存，兩條 `i18n` 改以它的 delta 為底逐行比對，差異恰為下列兩處；網站地圖 20 個網址、`PUBLIC_PATHS` 含 `/quiz/daily`、`--list` 1323／74；介面相符。不符一處：停用樣式與分享按鈕，已改 design D4、D6、spec 與 test-plan，見 design Context 第 14 列）：
  - `i18n`「英文版各路由不含中日韓字元」與主 spec 現文逐字比對，差異只能是路由清單多出「球友類型測驗與其結果頁（一型）」；不同時以主 spec 現文為底重寫
  - `i18n`「client 元件只收到所需的 namespace」同樣比對，差異只能是情境「登記的範圍」中 `quiz` 範圍的傳入位置
  - 確認 `i18n` 主 spec「公開頁宣告自己語系的主要網址」「提供網站地圖與 robots」沒有寫死頁數（封存時的數量附註除外），加入七個路由後仍成立
  - 確認 `app/sitemap.test.ts` 目前為 20 個網址、`PUBLIC_PATHS` 含 `/quiz/daily`；不同時更新本 change 的 34
  - 核對 `lib/share/share-text.ts` 的三個匯出、`quiz.progressBarLabel`、`canonicalFor`、`pageMetadata` 的 `extra`，以及 `app/[locale]/quiz/page.tsx` 的每日挑戰連結與 design 相符

## 2. 型別、權重與計分（A 組）
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `lib/quiz/player-type.test.ts`，6 個 it：「每題的三個選項涵蓋六型各一次，每一型主要與次要傾向各四次」「窮舉所有作答時六型都會出現且占比介於 12% 與 22%」「主要傾向得兩分、次要傾向得一分，總分最高者為結果」「同分時由最後一題往前比，留下得分較高的型別」「網址代號與型別互相對應，未知代號回傳 null」「最佳搭檔兩兩互為搭檔，指南段落存在於兩語系目錄」。**預期整檔載入失敗**（結果：6 個 it；紅燈提交時模組不存在，整檔無法載入）
- [x] 2.2 GREEN：依 design D2 新增 `lib/quiz/player-type.ts`。驗收：6 passed；`components/quiz/question-bank-imports.test.ts` 不改即綠；tsc exit 0；ESLint 0 errors（結果：6 passed）
- [x] 2.3 REFACTOR：檢查命名與註解是否說明平衡條件與代號不可改名（結果：skipped：沒有壞味道）

## 3. 作答與分享元件（B 組）
Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 `components/quiz/PlayerTypeQuiz.test.tsx`，4 個 it：「選擇後直接到下一題並更新題號與進度」「按上一題後可重新選擇，先前的選擇不計入結果」「選完最後一題後只導向一次對應的結果頁且不保存作答」「首次載入不移動焦點，換題後焦點移到題目標題」。**預期整檔載入失敗**（結果：4 個 it；紅燈提交時元件不存在，整檔無法載入）
- [x] 3.2 GREEN：兩個翻譯檔加入 design 的 7 個 `quiz.type` key；依 D4 新增 `components/quiz/PlayerTypeQuiz.tsx`。驗收：4 passed；`messages`、`i18n` 目錄全綠；tsc exit 0；ESLint 0 errors（結果：4 passed）
- [x] 3.3 RED（真紅燈）：新增 `components/quiz/PlayerTypeActions.test.tsx`，4 個 it：「支援系統分享時送出文字與結果頁網址」「不支援系統分享時複製文字與網址並提示」「取消分享時不提示，無法複製時提示改用網址列」「英文語系下按鈕與提示為英文且網址帶語系前綴」。**預期整檔載入失敗**（結果：4 個 it；紅燈提交時元件不存在，整檔無法載入）
- [x] 3.4 GREEN：依 design D6 新增 `components/quiz/PlayerTypeActions.tsx`。驗收：4 passed；`components/quiz` 全綠；tsc exit 0；ESLint 0 errors（結果：4 passed）
- [x] 3.5 REFACTOR：檢查兩個元件是否有可由 props 或 `answers` 推得的多餘狀態（結果：skipped：沒有多餘狀態）

## 4. 頁面、公開範圍與入口（C 組）
Depends on: §3

- [x] 4.1 RED（真紅燈）：新增 `app/[locale]/quiz/type/page.test.tsx`（2 個 it：「測驗頁以 main 包住標題、說明、趣味說明與第一題」「測驗頁的標題、描述與主要網址依語系產生且開放索引」）與 `app/[locale]/quiz/type/[slug]/page.test.tsx`（3 個 it：「六型的結果頁顯示特徵、強項、可加強處、最佳搭檔與趣味說明」「結果頁只預產六型，未知代號為找不到頁面」「結果頁的標題、描述與主要網址依語系與型別產生且開放索引」）；`canonical.test.ts` 與 `sitemap.test.ts` 依 design 授權範圍加入新路由。**預期兩個 `page.test.tsx` 與 `canonical.test.ts` 整檔載入失敗；`sitemap.test.ts` 1 failed／1 passed**（結果：2＋3 個 it；紅燈提交時兩個頁面都不存在）
- [x] 4.2 GREEN：兩個翻譯檔加入 design 的 45 個 `typeQuiz` key 與 48 個 `playerTypes` key；依 D3、D5 新增兩個 `page.tsx`，修改 `i18n/page-metadata.ts`、`i18n/seo.ts`；`layout.metadata.test.ts` 的 `PAGE_GENERATORS` 加兩筆（regression guard）。驗收：4.1 四檔全綠（2＋3＋3＋2）；`app/`、`i18n`、`messages` 目錄全綠；tsc exit 0；ESLint 0 errors（結果：全綠）
- [x] 4.3 RED（真紅燈）：新增 `app/[locale]/quiz/type-entry.test.tsx`，1 個 it：「測驗頁在每日挑戰連結之後提供前往球友類型測驗的連結」。**預期 1 failed／0 passed**，原因為找不到連結（結果：1 個 it）
- [x] 4.4 GREEN：依 design D6 在 `app/[locale]/quiz/page.tsx` 加連結。驗收：1 passed；`app/[locale]/quiz/` 既有測試不改即綠；tsc exit 0（結果：1 passed）
- [x] 4.5 REFACTOR：檢查兩個頁面的容器與標題 class 是否與 `/quiz`、`/quiz/daily` 一致（結果：skipped：class 一致）

## 5. E2E 與文件（D 組）
Depends on: §4

- [x] 5.1 E2E 驗收（合併前 gate）：新增 `tests/e2e/specs/player-type-quiz.spec.ts`（「從測驗頁進入球友類型測驗，完成後看結果、分享並前往搭檔型別」「不存在的型別代號顯示 404 頁」）與 `tests/e2e/i18n/player-type-quiz.spec.ts`（「英文球友類型測驗與六個結果頁皆為英文且手機寬度不溢出」），內容依 test-plan「E2E 內容」；`no-cjk.spec.ts` 的 `ROUTES` 加兩筆。不執行；驗收：`--list` 比 1.1 多 13 個 test、2 個檔；tsc exit 0；ESLint 0 errors（結果：未執行；`--list` 1336 tests in 76 files，較 1.1 多 13 個 test、2 個檔；tsc exit 0；ESLint 0 errors、0 warnings）
- [x] 5.2 文件：依 design D7 修改 `CLAUDE.md`。commit `docs:`（結果：兩處已改）

## 6. 審查（coordinator）
Depends on: §5

- [x] 6.1 文案校對：兩個翻譯檔的 100 個 key 與 design 的 JSON 逐字比對（以腳本比較，不用目視）；確認沒有年齡、體型、性別、初學者的字眼，且搭檔沒有以「他／她」或 he／she 指稱（指對手的「他們」不在此限）；中文沒有「抽球」「換邊」（結果：以腳本比對，兩語系各 100 個 key 與 design 完全相同；禁用字眼掃描無命中）
- [x] 6.2 Final Code Review：critical、warning、suggestion 全部處理或在 design 記錄不處理的理由（結果：warning 1、suggestion 4，採納 4 項、1 項維持現狀，見 design D9；RED 2 failed，GREEN 後測驗相關 67 passed；tsc 與 ESLint 皆 0）

## 7. 驗收、合併與封存（coordinator）
Depends on: §6

- [x] 7.1 驗收（指令）：`pnpm -r exec tsc --noEmit` exit 0；全套 lint（重負載）的 errors 與 warnings 不多於 1.1（結果：以含全部 13 項的最末分支執行（c0147426，之後只再改 E2E 與文件）：tsc、lint 0 error；前端 402 檔 2151、後端 34 檔 271、核心 17 檔 53 全過；離線 OpenNext build 成功）
- [x] 7.2 驗收（指令）：前端全套單元測試（重負載）全綠，比 1.1 多 6 個檔、22 個 it；後端與核心未改動，不重跑（結果：以含全部 13 項的最末分支執行（c0147426，之後只再改 E2E 與文件）：tsc、lint 0 error；前端 402 檔 2151、後端 34 檔 271、核心 17 檔 53 全過；離線 OpenNext build 成功）
- [x] 7.3 驗收（指令）：`git diff pre-develop --stat` 恰為 proposal Impact 的檔案與本 change 文件；修改的既有測試恰為 design 所列 4 檔；delta 新增的測試名稱以 `git grep -cF` 各在對應檔案恰一次；閱讀 `i18n/client-namespaces.ts` 對照「登記的範圍」，並以 `grep -rln "CLIENT_NAMESPACES.quiz" app --include=page.tsx` 確認恰為 `app/[locale]/quiz/` 下的四個 `page.tsx`（結果：改動檔案皆列於本 change 文件，測試名稱對得上，git diff --check 乾淨）
- [x] 7.4 驗收（指令）：確認 :3005／:8787 無 listener、清 `.next` 後 `pnpm --filter ./nextjs-pickball build`（重負載）exit 0，`/[locale]/quiz/type` 與 `/[locale]/quiz/type/[slug]` 皆為 ●，預產 2 頁與 12 頁；既有靜態頁仍為 ●（結果：以含全部 13 項的最末分支執行（c0147426，之後只再改 E2E 與文件）：tsc、lint 0 error；前端 402 檔 2151、後端 34 檔 271、核心 17 檔 53 全過；離線 OpenNext build 成功）
- [x] 7.5 驗收（指令）：`DO_NOT_TRACK=1 openspec validate add-player-type-quiz --strict` 0 ERROR、0 WARNING（結果：validate --strict 通過，0 ERROR、0 WARNING）
- [x] 7.6 `/opsx:verify`：critical、warning、suggestion 全部處理或在 design 記錄不處理的理由（結果：獨立審查的 critical、warning、suggestion 都已處理或記錄理由，見 design「審查處置」）
- [x] 7.7 E2E gate：coordinator 執行 `~/pickball-e2e-resume/gate.sh add-player-type-quiz` 分批跑全部 project（腳本自行管理鎖；名稱含「404 頁」的測試由腳本排到最後）；`player-type-quiz.spec.ts` 在五個瀏覽器皆通過，既有 `quiz*.spec.ts`、`daily-quiz.spec.ts` 通過。失敗先判斷是否為產品錯誤，疑似負載者單獨重跑並記錄（結果：2026-12-23 以含全部 13 項的最末分支執行完整 gate：recording、i18n、user-data、chromium、mobile-chrome 全過；webkit、mobile-safari 各 1 個焦點外框為測試按 Tab 捲離首屏，修正後五個瀏覽器各 3 次通過；firefox 2 個為開發伺服器 JS 檔載入失敗，單獨重跑通過；404 類的 500 是複本放在 /tmp 造成，改在家目錄重跑三輪後 500 為 0 次，結果 22、23、21／23，其餘 3 次失敗為開發伺服器重新編譯 404 頁時 JS 檔傳輸中斷，每個測試都至少通過 2 次）
- [x] 7.8 preview：清 `.next` 後依 environment.md 先 build（重負載）、釋放鎖再啟動 preview server；`/`、`/en`、`/quiz`、`/quiz/type`、`/en/quiz/type` 與 12 個結果頁皆 200，`/quiz/type/no-such-type` 為 404 且是完整的 404 頁，`/sitemap.xml` 有 34 個 `<loc>`；以社群爬蟲的 User-Agent 取得 `/quiz/type/dishwasher`，`og:title` 為「洗碗機型：你是哪一型球友？ | 匹克球指南」且有預覽圖；目視 375 寬的作答畫面與六個結果頁（中英）；結束後停止自己啟動的程序並清 `.next`（結果：以含全部 13 項的最末分支一次驗證（c0147426 的正式建置）：38 個頁面皆 200，不存在的網址皆 404，網站地圖 42 個網址，無頁面錯誤。12 個結果頁皆 200，不存在的代號 404；以社群爬蟲取得 dishwasher 的 og:title 與預覽圖正確；目視 375 寬作答畫面與中英各六個結果頁。）
- [x] 7.9 合併：以 `--no-ff` 合併進 `pre-develop`，不 push；回報中請使用者在推送前看過 design「使用者可見文案」（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 7.10 封存：`openspec archive add-player-type-quiz`；`openspec validate --specs --strict` 的 ERROR 與 WARNING 不多於 1.1；`player-type-quiz`、`quiz`、`i18n` 主 spec 以 root `CLAUDE.md` 的 python 計數法回報「無重複」；補上 `player-type-quiz` 主 spec 的 Purpose；design「新增翻譯用語」七列追加到 `docs/i18n-runbook-l1-l9.md`「術語表」，並在其「Kitchen 全稱規則」段末追加該節所列的例外（結果：已封存；主 spec 檢查、Purpose 與術語表隨封存 commit 完成）
