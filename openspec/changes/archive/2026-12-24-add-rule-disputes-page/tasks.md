# Tasks: add-rule-disputes-page

> **commit**：RED `test:`、GREEN `feat:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨；起點見 environment.md）
- [x] 1.2 下載 2026、2027 規則書，逐條核對 design「規則核對」的條號與差異（結果：答案在兩版都成立；三條的期限以 2027 版為準，審查後修正）

## 2. 頁面與分享
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `app/[locale]/rulings/page.test.tsx`（2 個 it）、`components/rulings/ShareRulingButton.test.tsx`（2 個 it）、`app/[locale]/rulings/entry-links.test.tsx`（1 個 it）。**預期前兩檔載入失敗、第三檔 1 failed**（結果：兩檔載入失敗、1 failed，符合預期）
- [x] 2.2 GREEN：依 design 新增頁面、按鈕、資料與文案，加入 `PUBLIC_PATHS`、`PageNamespace` 與兩個入口；更新三個清單測試與首頁快照。驗收：新測試 5 passed；`app`、`components/guide`、`messages`、`i18n` 全綠；`tsc` 0；ESLint 0（結果：相關 343 passed；tsc、ESLint 0；快照差異只有兩處「（握拍的手除外）」與入口文字）
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped：沒有壞味道）

## 3. E2E 與文件
Depends on: §2

- [x] 3.1 E2E：新增 `tests/e2e/i18n/rulings.spec.ts`（1 個 test），`no-cjk.spec.ts` 加一個路由。驗收：以 `one.sh` 單獨執行通過，速查表的列印 E2E 仍為一頁（結果：單獨執行 25 passed（含速查表列印仍為一頁、no-cjk））
- [x] 3.2 文件：前端 `CLAUDE.md` 的路由清單加一條（結果：已加）

## 4. 審查（coordinator）
Depends on: §3

- [x] 4.1 文案：兩個翻譯檔與 design 的表逐字比對（結果：50 個值逐字相符，條號一致）
- [x] 4.2 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：0 critical、5 warning、11 suggestion，全部處理，見 design「審查處置」）

## 5. 驗收、合併與封存（coordinator）
Depends on: §4

- [x] 5.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-rule-disputes-page offline`（結果：六個 change 依序相疊，在最末的 91b4a32d 一次驗收：validate／core／hono／tsc／build 皆 0，lint 0 errors、2 warnings（既有）；前端 417 檔 2191、後端 34 檔 271、核心 17 檔 53 全部通過）
- [x] 5.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-rule-disputes-page --strict` 0 ERROR（結果：validate --strict 通過，0 ERROR）
- [x] 5.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件（結果：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件）
- [x] 5.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-rule-disputes-page add-rule-disputes-page`（結果：在 91b4a32d 跑完整 E2E：recording 17、i18n 130、user-data 64、chromium 238、webkit 225、mobile-chrome 235、404 類 23 全部通過；firefox 223 過 2 失敗、mobile-safari 224 過 1 失敗，三者都是開發伺服器的 script chunk 載入失敗，同版本單獨重跑 firefox 18/18、mobile-safari 2/2 通過）
- [x] 5.5 目視：375 與 1280 寬，中英各一；速查表與首頁的入口（結果：91b4a32d 的正式建置以 preview 確認：320、375、1280 寬中英沒有水平捲動；速查表與首頁入口可點並到達頁面）
- [x] 5.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 5.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；Purpose 不是 TBD；再執行 `land.sh --finish`（結果：已封存；主 spec 檢查隨封存 commit 完成）
