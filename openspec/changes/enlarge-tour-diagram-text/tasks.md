# Tasks: enlarge-tour-diagram-text

> **commit**：RED `test:`、GREEN `feat:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨；起點 5f1c62bc）

## 2. 放大圖中文字
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `components/tour/diagram-text-size.test.tsx`（2 個 it）。**預期兩個都失敗，列出低於 10px 的文字**（結果：兩個都失敗，中英文各列出多處低於 10px 的文字，最小 5px）
- [x] 2.2 GREEN：依 design 調整四個 stage，並在 `tests/e2e/helpers/tour-narrow-layout.ts` 加上字級、範圍與重疊檢查。驗收：新測試 2 passed；`/tour` 既有測試零修改全綠；`tsc` 0；ESLint 0（結果：新測試 2 passed；/tour 相關單元測試 20 檔／88 passed，既有測試零修改；tsc、ESLint 0；E2E 待執行）
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped：沒有壞味道）

## 3. 審查
Depends on: §2

- [x] 3.1 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：審查意見全部處理，見 design「審查處置」）

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [x] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh enlarge-tour-diagram-text offline`（結果：於 abb17e09（相疊的最末分支）：validate／core／hono／tsc／lint／test／build 皆 0；前端 429 檔 2245、後端 34 檔 271、核心 17 檔 53 全部通過）
- [x] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate enlarge-tour-diagram-text --strict` 0 ERROR（結果：validate --strict 通過，0 ERROR）
- [x] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件（結果：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件）
- [x] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/enlarge-tour-diagram-text enlarge-tour-diagram-text`（可與相疊的 change 共用）（結果：gate-copy.sh 於 9269d5b7（三個相疊 change 的最末分支）：8 個 project 與 404 段共 1399 passed、42 skipped、0 failed）
- [x] 4.5 目視：320、375 與 1280 寬，中英各一；四張圖（結果：相疊的最末分支 的正式建置以 preview 確認：320、375、1280 寬中英，四張圖皆正常）
- [x] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；再執行 `land.sh --finish`（結果：已封存；主 spec 檢查隨封存 commit 完成）
