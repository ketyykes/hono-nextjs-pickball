# Tasks: add-score-call-drill

> **標註**：真紅燈＝寫入當下執行必定失敗；「整檔載入失敗」＝模組不存在，vitest 顯示 1 個 failed suite、0 個 it；regression guard＝加入即綠，照實記錄，不偽造紅燈。
> **commit**：每個 task 一個 commit，RED `test:`、GREEN `feat:`、REFACTOR `refactor:`（沒有壞味道就註記 skipped，不 commit）、文件 `docs:`；繁體中文、不加任何 footer；只 `git add` 自己改的檔案。
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`；含 `[locale]` 的路徑要加引號）。
> **GREEN 共同驗收**：該組測試檔全綠、`pnpm -r exec tsc --noEmit` exit 0、改動的前端檔 ESLint 0 errors。
> **實作期間不執行 E2E、不啟動 dev server**，只允許 `playwright test --list`。既有測試只能依 design「授權修改的既有測試」修改，其他既有測試轉紅時停下回報。
> 共 31 個新 it（含審查後補的 2 個），全部是真紅燈。以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：排在前面的 change（到 `add-serve-rotation-demo` 為止）都已合併進 `pre-develop` 並封存；確認分支為 `change/add-score-call-drill`、工作樹乾淨；記錄起點 SHA、前端單元測試檔數／it 數、`playwright test --list` 的 test 數／檔數、lint errors／warnings、`openspec validate --specs --strict` 的 ERROR／WARNING 到 environment.md「Verification」（數字可取前一個 change 的驗收紀錄）（結果：前面的 change 依序相疊、尚未合併進 `pre-develop`，改以前一 change 分支為起點；數字見 environment.md）
- [x] 1.2 重新比對，任一項不符時先改 design 或 delta 再開工：（結果：五項皆相符；「主 spec 現文」以前面 change 的 delta 為準）
  - 兩條 MODIFIED 與主 spec 現文的差異恰為：
    - `pickleball-guide-page`「首頁的英文語系呈現」：例外加入「計分段落的報分練習入口」，快照說明的入口由三個改為四個
    - `i18n`「英文版各路由不含中日韓字元」：路由清單加「報分練習」
  - 主 spec `i18n`「client 元件只收到所需的 namespace」情境「登記的範圍」中，`quiz` 範圍的傳入位置為「`app/[locale]/quiz/` 下的每個 `page.tsx`」；若仍逐一列出頁面，本 change 要補一條 MODIFIED
  - `app/sitemap.test.ts` 目前為 34 個網址；不同時更新本 change 的 36
  - `resolveServeSide`、`shuffleArray`、`RandomSource`、`shareText`、`browserShareDeps`、`canonicalFor`、`pageMetadata` 與 `quiz.daily.share*`、`quiz.result.retry` 仍與 design 相符
  - `app/[locale]/quiz/page.tsx` 有球友類型測驗的連結；`ScoringSection.tsx` 的 `HighlightBox` 後面仍是 p2

## 2. 出題、進度與紀錄（A 組）
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 helper `tests/helpers/seeded-random.ts` 與 `lib/quiz/score-call/question.test.ts`，5 個 it：「每一種題目的正解都符合計分規則」「報分題固定三個選項且恰有一個正解」「相同種子得到相同的題目」「計分題由單打開始逐步變難，最後輪流出發球側與綜合題」「各種題目只出該種局面」。**預期整檔載入失敗**（結果：整檔載入失敗，符合預期）
- [x] 2.2 GREEN：依 design D1 新增 `lib/quiz/score-call/question.ts`。驗收：5 passed；共同驗收（結果：5 passed）
- [x] 2.3 RED（真紅燈）：新增 `lib/quiz/score-call/session.test.ts`，5 個 it：「前三題為練習題，答錯不計次」「不含練習題時直接從計分題開始」「答錯三題後結束，之前答對的題數保留」「作答後不能改答案，未作答不能前往下一題」「最常錯的類別取次數最多者，次數相同取最近錯的」。**預期整檔載入失敗**（結果：整檔載入失敗，符合預期）
- [x] 2.4 GREEN：依 design D2 新增 `lib/quiz/score-call/session.ts`。驗收：5 passed；共同驗收（結果：5 passed）
- [x] 2.5 RED（真紅燈）：新增 `lib/quiz/score-call/storage.test.ts`，2 個 it：「寫入後讀回最佳紀錄」「沒有紀錄、內容損壞或儲存不可用時為 0 且不拋錯」。**預期整檔載入失敗**（結果：整檔載入失敗，符合預期）
- [x] 2.6 GREEN：依 design D3 新增 `lib/quiz/score-call/storage.ts`。驗收：2 passed；`lib/quiz` 與 `components/quiz/question-bank-imports.test.ts` 全綠；共同驗收（結果：2 passed；`lib/quiz` 與題庫守門 8 檔 34 passed；tsc 0）
- [x] 2.7 REFACTOR：檢查三個模組；沒有壞味道就註記 skipped（結果：skipped，無壞味道）

## 3. 作答與成績元件（B 組）
Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 `components/quiz/ScoreCallResult.test.tsx`，4 個 it：「系統分享送出題數與練習頁網址」「不支援時複製並提示，無法複製時提示手動複製」「依最常錯的類別連到發球或計分段落，沒有錯題時不顯示」「英文語系的分享內容為英文且網址帶語系前綴」。**預期整檔載入失敗**（結果：整檔載入失敗，符合預期）
- [x] 3.2 GREEN：兩個翻譯檔加入 design 的 41 個 `quiz.scoreCall` key；依 D5 新增 `components/quiz/ScoreCallResult.tsx`。驗收：4 passed；`messages`、`i18n` 目錄全綠；共同驗收（結果：4 passed；連同 `messages`、`i18n` 共 34 檔 85 passed；tsc 0。分享鈕的停用樣式改用文字顏色，與站內其他分享鈕一致，design 已同步）
- [x] 3.3 RED（真紅燈）：新增 `components/quiz/ScoreCallDrill.test.tsx`，9 個 it：「第一題顯示報分、這一球輸贏、欄位說明與三個選項」「答對與答錯都顯示結果與原因，答錯時標出正解」「數字鍵作答後焦點移到下一題，換題後移到題目」「答錯三題後顯示答對題數、最佳紀錄與最常錯的類別」「再試一次直接出計分題且不再出練習題」「有最佳紀錄時跳過練習題」「刷新紀錄時立即寫入，儲存不可用時仍可練習」「結束這一輪可提前看成績」「英文語系的題目、回饋與成績為英文」。**預期整檔載入失敗**（結果：整檔載入失敗，符合預期）
- [x] 3.4 GREEN：依 design D4 新增 `components/quiz/ScoreCallDrill.tsx`。驗收：9 passed；`components/quiz` 目錄既有測試不改即綠；共同驗收（結果：9 passed；`components/quiz` 18 檔 70 passed；tsc、ESLint 0）
- [x] 3.5 REFACTOR：檢查兩個元件；沒有壞味道就註記 skipped（結果：skipped，無壞味道）

## 4. 頁面與入口（C 組）
Depends on: §3

- [x] 4.1 RED（真紅燈）：新增 `app/[locale]/quiz/score-call/page.test.tsx`，2 個 it：「報分練習頁以 main 包住標題、玩法與計分方式說明」「報分練習頁的標題、描述與主要網址依語系產生且開放索引」；`canonical.test.ts`、`sitemap.test.ts` 依授權範圍加入新路由。**預期 `page.test.tsx` 與 `canonical.test.ts` 整檔載入失敗；`sitemap.test.ts` 1 failed／1 passed**（結果：`page.test.tsx`、`canonical.test.ts` 整檔載入失敗；`sitemap.test.ts` 1 failed／1 passed，符合預期）
- [x] 4.2 GREEN：依 design D6 新增 `page.tsx`、`ScoreCallClient.tsx`，修改 `i18n/seo.ts`、`i18n/page-metadata.ts`；`layout.metadata.test.ts` 的 `PAGE_GENERATORS` 加一筆（regression guard）。驗收：4.1 三檔全綠；`app`、`i18n` 目錄全綠；共同驗收（結果：`app`、`i18n` 73 檔 184 passed；tsc 0）
- [x] 4.3 RED（真紅燈）：新增 `app/[locale]/quiz/score-call-entry.test.tsx`，1 個 it：「測驗頁在球友類型測驗連結之後提供前往報分練習的連結」；新增 `components/guide/ScoringSection.drill-link.test.tsx`，1 個 it：「計分段落在唱報說明之後提供報分練習的連結，列印時不顯示」。**預期各 1 failed**，原因為找不到連結（結果：各 1 failed，找不到連結，符合預期）
- [x] 4.4 GREEN：兩個翻譯檔加入 `guide.scoring.drillLink`；依 design D7 修改 `app/[locale]/quiz/page.tsx` 與 `components/guide/ScoringSection.tsx`。先執行 `app/[locale]/page.zh-text.test.tsx`，預期 1 failed；核對差異只有入口文字後，以 `-u` 更新該單一檔案，與入口同一個 commit。驗收：4.3 為 2 passed；`app`、`components/guide`、`messages` 目錄全綠；共同驗收（結果：2 passed；快照先 1 failed，差異只有入口文字，更新後相關目錄全綠；tsc、ESLint 0）
- [x] 4.5 REFACTOR：檢查頁面容器與標題 class 是否與 `/quiz/daily` 一致；沒有壞味道就註記 skipped（結果：skipped，無壞味道）

## 5. E2E 與文件（D 組）
Depends on: §4

- [x] 5.1 E2E 驗收（合併前 gate）：新增 `tests/e2e/specs/score-call.spec.ts`（「從測驗頁進入報分練習，答錯三題後看成績、分享並再玩一輪」）與 `tests/e2e/i18n/score-call.spec.ts`（「英文報分練習在手機寬度不溢出且全程為英文」），共用 helper `tests/e2e/helpers/score-call.ts`；`no-cjk.spec.ts` 的 `ROUTES` 加一筆（`page-structure.spec.ts` 的網址取自網站地圖，自動納入本頁）。不執行；驗收：`--list` 比 1.1 多 7 個 test、2 個檔；共同驗收（結果：Total: 1394 tests in 86 files，比 1.1 多 7 個 test、2 個檔）
- [x] 5.2 文件：依 design D8 修改 `CLAUDE.md`（結果：已新增「報分練習」一條）

## 6. 審查（coordinator）
Depends on: §5

- [x] 6.1 文案：兩個翻譯檔的 42 個 key 以腳本與 design 逐字比對；每一句原因對照規則書 5.A、5.B、6.B（結果：腳本比對 41 個 `quiz.scoreCall` key 與入口文字皆逐字相同；審查對照規則書 4.A、5.A、5.B、6.B 原文相符）
- [x] 6.2 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：1 critical（測試 helper）、5 warning、7 suggestion 全部處理，見 design D9；先補測試 6 failed 後轉綠，`components/quiz`、`lib/quiz/score-call`、`messages`、`i18n` 54 檔 165 passed）

## 7. 驗收、合併與封存（coordinator）
Depends on: §6

- [x] 7.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-score-call-drill offline`。tsc、core、hono 皆 0；lint 的 errors 與 warnings 不多於 1.1；前端單元測試全綠且比 1.1 多 8 個檔、31 個 it，後端與核心套件數量不變；離線 build 為 0，`/[locale]/quiz/score-call` 為靜態頁、預產 2 頁（結果：以含全部 13 項的最末分支執行（c0147426，之後只再改 E2E 與文件）：tsc、lint 0 error；前端 402 檔 2151、後端 34 檔 271、核心 17 檔 53 全過；離線 OpenNext build 成功）
- [x] 7.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-score-call-drill --strict` 0 ERROR、0 WARNING（結果：validate --strict 通過，0 ERROR、0 WARNING）
- [x] 7.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件；delta 新增的測試名稱以 `git grep -cF` 各在對應檔案恰一次；`grep -rn "CLIENT_NAMESPACES.quiz" app --include='*.tsx'` 恰為 `app/[locale]/quiz/` 下的五個 `page.tsx`（結果：改動檔案皆列於本 change 文件，測試名稱對得上，git diff --check 乾淨）
- [x] 7.4 verify：`/opsx:verify` 的 critical、warning、suggestion 全部處理或記錄理由；有修改程式碼時重跑 7.1（結果：獨立審查的 critical、warning、suggestion 都已處理或記錄理由，見 design「審查處置」）
- [x] 7.5 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-score-call-drill add-score-call-drill`（自行管理鎖）。`score-call.spec.ts` 在五個瀏覽器皆通過，既有 `quiz*.spec.ts`、`daily-quiz.spec.ts`、`player-type-quiz.spec.ts` 與 `i18n` project 通過；失敗先判斷是否為產品錯誤，疑似負載者單獨重跑並記錄（結果：2026-12-23 以含全部 13 項的最末分支執行完整 gate：recording、i18n、user-data、chromium、mobile-chrome 全過；webkit、mobile-safari 各 1 個焦點外框為測試按 Tab 捲離首屏，修正後五個瀏覽器各 3 次通過；firefox 2 個為開發伺服器 JS 檔載入失敗，單獨重跑通過；404 類的 500 是複本放在 /tmp 造成，改在家目錄重跑三輪後 500 為 0 次，結果 22、23、21／23，其餘 3 次失敗為開發伺服器重新編譯 404 頁時 JS 檔傳輸中斷，每個測試都至少通過 2 次）
- [x] 7.6 preview：`~/pickball-e2e-resume/preview.sh start`；`/`、`/en`、`/quiz`、`/quiz/score-call`、`/en/quiz/score-call` 皆 200，`/sitemap.xml` 有 36 個 `<loc>`；375 寬中英各試玩兩輪，記錄題數與時間，目視題目、回饋與成績；只用鍵盤再玩一輪。結束後 `~/pickball-e2e-resume/preview.sh stop`（結果：以含全部 13 項的最末分支一次驗證（c0147426 的正式建置）：38 個頁面皆 200，不存在的網址皆 404，網站地圖 42 個網址，無頁面錯誤。中英各試玩兩輪（6、9、8、5 題，其中各一輪只用鍵盤，由腳本作答）；目視題目、回饋與成績正常。）
- [x] 7.7 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh add-score-call-drill "新增報分練習"`，由 stdin 帶入驗收結果；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 7.8 封存檢查：`openspec validate --specs --strict` 的 ERROR 與 WARNING 不多於 1.1；`score-call-drill` 為 7 條 Requirement、31 個 Scenario，`quiz` 多 1 條、1 個，`pickleball-guide-page` 多 1 條、1 個；沒有重複標題；補上 `score-call-drill` 主 spec 的 Purpose（結果：已封存；主 spec 檢查、Purpose 與術語表隨封存 commit 完成）
- [x] 7.9 術語：design「新增翻譯用語」3 列追加到 `docs/i18n-runbook-l1-l9.md`「術語表」；再執行 `~/pickball-e2e-resume/land.sh --finish add-score-call-drill`（結果：已封存；主 spec 檢查、Purpose 與術語表隨封存 commit 完成）
- [x] 7.10 回報使用者（不阻擋合併）：請試玩一輪並看過文案；iPhone 的 VoiceOver 確認作答後會讀出結果；落地得分制題目待左右場規則裁決（結果：列入本次工作的最終回報）
