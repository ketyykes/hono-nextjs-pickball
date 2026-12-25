# Tasks: add-tools-overview-page

> **commit**：RED `test:`、GREEN `feat:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨，起點見 environment.md）

## 2. 頁面與入口
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `app/[locale]/tools/page.test.tsx`（4 個 it），更新 `components/guide/Conclusion.next-step.test.tsx`（2 個 it）。**預期前者載入失敗，後者斷言失敗**（結果：真紅燈：page.test.tsx 載入失敗，結語 2 個斷言失敗）
- [x] 2.2 GREEN：依 design 新增頁面、資料、文案與入口，加入 `PUBLIC_PATHS`、`PageNamespace`；更新清單測試、列印測試、首頁快照與 E2E。驗收：新測試全綠；`app`、`components/guide`、`messages`、`i18n` 全綠；`tsc` 0；ESLint 0（結果：app、components/guide、components/layout、messages、i18n、data 共 147 檔 425 passed；tsc 0；ESLint 0；首頁快照只多出兩個入口的文字）
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped，沒有壞味道）

## 3. 文件與審查
Depends on: §2

- [x] 3.1 文件：前端 `CLAUDE.md` 的路由清單加一條（結果：已加入路由清單）
- [x] 3.2 文案：兩個翻譯檔與 design 的表逐字比對（結果：逐字比對一致）
- [x] 3.3 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：critical 1、warning 4、suggestion 5 全部處理，見 design「審查處置」）

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [x] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-tools-overview-page offline`（結果：於 0074fcea（相疊的最末分支）：validate／core／hono／tsc／lint／test／build 皆 0；前端 434 檔 2260、後端 34 檔 271、核心 17 檔 53 全部通過）
- [x] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-tools-overview-page --strict` 0 ERROR（結果：validate --strict 通過，0 ERROR）
- [x] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件（結果：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件）
- [x] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-tools-overview-page add-tools-overview-page`（可與相疊的 change 共用）（結果：完整 E2E 於 0074fcea（相疊的最末分支）：1409 passed、42 skipped；404 段有 1 個測試失敗，單獨重跑 8 次與整批再跑 3 輪都能通過，另外兩個偶發失敗由追蹤確認是 next dev 重寫 404 頁程式檔造成（ERR_CONTENT_LENGTH_MISMATCH），正式建置以三種瀏覽器各開 20 次皆正常）
- [x] 4.5 目視：320、375 與 1280 寬，中英各一；首頁兩處入口（結果：相疊的最末分支 的正式建置以 preview 確認：320、375、1280 寬中英，頁面與首頁入口皆正常，連結至少 44px）
- [x] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；Purpose 不是 TBD；再執行 `land.sh --finish`（結果：已封存；主 spec 檢查隨封存 commit 完成）
