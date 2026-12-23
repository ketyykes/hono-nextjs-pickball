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

- [ ] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh expand-quiz-question-bank offline`；可與後續 change 一起以最末分支執行
- [ ] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate expand-quiz-question-bank --strict` 0 ERROR
- [ ] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件
- [ ] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh`；可與後續 change 一起以最末分支執行
- [ ] 4.5 目視：最長的題目在 320 寬，中英各一，作答後的解說完整
- [ ] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push
- [ ] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；沒有重複標題；再執行 `land.sh --finish`
