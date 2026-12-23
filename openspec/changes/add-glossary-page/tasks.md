# Tasks: add-glossary-page

> **commit**：RED `test:`、GREEN `feat:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨；起點見 environment.md）

## 2. 頁面、搜尋與入口
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `app/[locale]/glossary/page.test.tsx`（3 個 it）與 `components/glossary/GlossaryBrowser.test.tsx`（1 個 it）。**預期兩檔都載入失敗**（結果：兩檔皆因匯入不存在的模組而載入失敗，符合預期）
- [x] 2.2 GREEN：依 design 新增頁面、搜尋元件、資料、文案與入口，加入 `PUBLIC_PATHS`、`PageNamespace`；更新三個清單測試、`no-cjk.spec.ts`、`glossary.spec.ts` 與首頁快照。驗收：新測試 4 passed；`app`、`components/guide`、`messages`、`i18n` 全綠；`tsc` 0；ESLint 0（結果：新測試 4 passed；app、components/guide、messages、i18n 全綠；tsc、ESLint 0；首頁快照只多出入口文字）
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped：沒有壞味道）

## 3. 文件與審查
Depends on: §2

- [x] 3.1 文件：前端 `CLAUDE.md` 的路由清單加一條（結果：已加入路由清單）
- [x] 3.2 文案：兩個翻譯檔與 design 的表逐字比對（結果：逐字相符）
- [x] 3.3 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：critical 0、warning 8、suggestion 9；除「搜尋中切換錨點」不處理外全部處理，見 design「審查處置」）

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [x] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-glossary-page offline`（結果：於 15028717：validate／core／hono／tsc／lint／test／build 皆 0；前端 421 檔 2211、後端 34 檔 271、核心 17 檔 53 全部通過）
- [x] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-glossary-page --strict` 0 ERROR（結果：validate --strict 通過，0 ERROR）
- [x] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件（結果：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件）
- [x] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-glossary-page add-glossary-page`（可與相疊的 change 共用）（結果：於 15028717 完整執行：recording 17、i18n 135、user-data 64、chromium 240、firefox 227、webkit 227、mobile-chrome 237、mobile-safari 227 全過。404 段第 1 輪 Firefox 1 個失敗、第 2 輪 i18n 1 個失敗、第 3 輪 23 個全過；失敗原因已查明，只發生在開發伺服器：請求過不存在的網址後，next dev 會反覆重寫 404 頁的 chunk（30 秒 169 次），讀到一半即 ChunkLoadError，與本 change 無關）
- [x] 4.5 目視：320、375 與 1280 寬，中英各一；搜尋有結果與沒有結果；首頁入口（結果：15028717 的正式建置以 preview 確認：320、375、1280 寬中英沒有水平捲動；搜尋有結果與沒有結果、錨點、首頁入口高度 44px 以上皆正常）
- [x] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；Purpose 不是 TBD；再執行 `land.sh --finish`（結果：已封存；主 spec 檢查隨封存 commit 完成）
