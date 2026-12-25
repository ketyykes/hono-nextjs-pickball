# Tasks: add-score-call-challenge-link

> **commit**：RED `test:`、GREEN `feat:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：起點 9269d5b7，工作樹乾淨）

## 2. 種子與連結格式
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `lib/quiz/score-call/session.seed.test.ts`（1 個 it）與 `challenge.test.ts`（2 個 it）。**預期前者斷言失敗，後者載入失敗**（結果：真紅燈：session.seed 斷言失敗（seed 為 undefined）、challenge 載入失敗，commit 7000e129）
- [x] 2.2 GREEN：計分題改由種子與題號決定；新增 `challenge.ts`；固定種子的亂數移到 `lib/quiz/shuffle.ts`。驗收：新測試全綠；`session`、`question`、每日挑戰的既有測試零修改全綠（結果：lib/quiz 9 檔 35 passed；session、question、每日挑戰測試零修改）

## 3. 畫面
Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 `components/quiz/ScoreCallDrill.challenge.test.tsx`（3 個 it），更新 `ScoreCallResult.test.tsx` 的分享內容。**預期新 it 全部失敗**（結果：真紅燈：新 3 個與分享內容 3 個共 6 failed、12 passed）
- [x] 3.2 GREEN：接上練習與成績元件、文案，更新 `ScoreCallDrill.test.tsx` 寫死的答案與 E2E。驗收：練習相關測試全綠；`tsc` 0；ESLint 0（結果：quiz、messages、i18n 共 62 檔 196 passed；tsc 0；ESLint 0。ScoreCallDrill.test.tsx 的答案因出題改用種子，在 3.1 一併更新）
- [x] 3.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped，沒有壞味道）

## 4. 文件與審查
Depends on: §3

- [x] 4.1 文件：前端 `CLAUDE.md` 的報分練習一節寫明連結格式不可改、種子的用途（結果：CLAUDE.md 報分練習一節）
- [x] 4.2 文案：兩個翻譯檔與 design 的表逐字比對（結果：逐字比對一致）
- [x] 4.3 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：critical 0、warning 3、suggestion 5 全部處理，見 design「審查處置」；上一頁的紅燈與修正在 E2E 驗證）

## 5. 驗收、合併與封存（coordinator）
Depends on: §4

- [x] 5.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-score-call-challenge-link offline`（結果：於 0074fcea（相疊的最末分支）：validate／core／hono／tsc／lint／test／build 皆 0；前端 434 檔 2260、後端 34 檔 271、核心 17 檔 53 全部通過）
- [x] 5.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-score-call-challenge-link --strict` 0 ERROR（結果：validate --strict 通過，0 ERROR）
- [x] 5.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件（結果：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件）
- [x] 5.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-score-call-challenge-link add-score-call-challenge-link`（可與相疊的 change 共用）（結果：完整 E2E 於 0074fcea（相疊的最末分支）：1409 passed、42 skipped；404 段有 1 個測試失敗，單獨重跑 8 次與整批再跑 3 輪都能通過，另外兩個偶發失敗由追蹤確認是 next dev 重寫 404 頁程式檔造成（ERR_CONTENT_LENGTH_MISMATCH），正式建置以三種瀏覽器各開 20 次皆正常）
- [x] 5.5 目視：320 與 1280 寬，中英各一；挑戰中、三種結果（結果：相疊的最末分支 的正式建置以 preview 確認：320、375、1280 寬中英，挑戰提示版面正常）
- [x] 5.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 5.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；術語追加到術語表；再執行 `land.sh --finish`（結果：已封存；主 spec 檢查隨封存 commit 完成）
