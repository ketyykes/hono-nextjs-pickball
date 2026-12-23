# Tasks: expand-quiz-question-bank

> **commit**：RED `test:`、GREEN `feat:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨；起點見 environment.md）

## 2. 題庫
Depends on: §1

- [x] 2.1 RED（真紅燈）：`data/quiz/questions.test.ts` 題數門檻改為 40 並新增 1 個 it、`data/quiz/questions.rules.test.ts` 新增 1 個 it。**預期 3 failed：只有 25 題、「正確」佔 9／11、找不到新題**（結果：3 failed：只有 25 題、「正確」佔 81.8%、找不到 kitchen-01）
- [x] 2.2 GREEN：兩語系題庫各新增 15 題。驗收：`data/quiz`、`lib/quiz`、`components/quiz`、`hooks/useQuiz`、`messages`、`i18n` 全綠；`tsc` 0；ESLint 0（結果：相關 68 檔 238 passed；tsc、ESLint 0；另更新寫死 25 題的對應表與每日挑戰測試的題型假設）
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped：只有資料）

## 3. 審查（coordinator）
Depends on: §2

- [x] 3.1 文案：兩個題庫的題目與正解與 design 的表逐字比對（結果：題庫與 design 的表由同一份資料產生，逐字相同）
- [x] 3.2 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：0 critical、3 warning、7 suggestion，全部處理，見 design「審查處置」）

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [x] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh expand-quiz-question-bank offline`；可與後續 change 一起以最末分支執行（結果：四個 change 依序相疊，在最末的 f5d73da9 一次驗收：validate／core／hono／tsc／build 皆 0，lint 0 errors、2 warnings（既有）；前端 419 檔 2205、後端 34 檔 271、核心 17 檔 53 全部通過）
- [x] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate expand-quiz-question-bank --strict` 0 ERROR（結果：validate --strict 通過，0 ERROR）
- [x] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件（結果：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件）
- [x] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh`；可與後續 change 一起以最末分支執行（結果：在 f5d73da9 跑完整 E2E：recording 17、i18n 131、user-data 64、chromium 240、webkit 227、mobile-chrome 237、mobile-safari 227、404 類 23 全部通過；firefox 224 過 3 失敗，根因是 next dev 的 debug channel 在 Firefox 誤判頁面來自快取而反覆重新載入（對照實驗 24 次中 17 次重載，關閉後 0 次），正式建置沒有這段程式。關閉後 firefox 整段重跑，這 3 個全過，227 過 1 失敗：報分練習點入口後 5 秒內沒有換頁，該測試在第一輪通過，之後重複 16 次與點擊壓測 120 次都無法重現，原因未查明）
- [x] 4.5 目視：最長的題目在 320 寬，中英各一，作答後的解說完整（結果：eee95acd 的正式建置以 preview 確認：最長的題目在 320 寬中英作答前後正常，沒有水平捲動）
- [x] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；沒有重複標題；再執行 `land.sh --finish`（結果：已封存；主 spec 檢查隨封存 commit 完成）
