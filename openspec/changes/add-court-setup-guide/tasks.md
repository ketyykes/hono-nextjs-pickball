# Tasks: add-court-setup-guide

> **commit**：RED `test:`、GREEN `feat:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨；起點見 environment.md）

## 2. 頁面與入口
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `app/[locale]/court-setup/page.test.tsx`（5 個 it）。**預期整檔載入失敗**（結果：整檔載入失敗，符合預期）
- [x] 2.2 GREEN：依 design 新增頁面、示意圖、資料、文案與入口，加入 `PUBLIC_PATHS`、`PageNamespace`；更新三個清單測試、`no-cjk.spec.ts` 與首頁快照。驗收：新測試 5 passed；`app`、`components/guide`、`messages`、`i18n` 全綠；`tsc` 0；ESLint 0（結果：前端 app、components、messages、i18n 共 255 檔 958 passed；tsc、ESLint 0；快照差異只有入口文字）
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped：沒有壞味道）

## 3. 文件與審查
Depends on: §2

- [x] 3.1 文件：前端 `CLAUDE.md` 的路由清單加一條（結果：已加）
- [x] 3.2 文案：兩個翻譯檔與 design 的表逐字比對（結果：design 的表與兩個翻譯檔由同一份資料產生）
- [x] 3.3 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：0 critical、8 warning、6 suggestion，全部處理，見 design「審查處置」）

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [x] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-court-setup-guide offline`（結果：四個 change 依序相疊，在最末的 f5d73da9 一次驗收：validate／core／hono／tsc／build 皆 0，lint 0 errors、2 warnings（既有）；前端 419 檔 2205、後端 34 檔 271、核心 17 檔 53 全部通過）
- [x] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-court-setup-guide --strict` 0 ERROR（結果：validate --strict 通過，0 ERROR）
- [x] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件（結果：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件）
- [x] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-court-setup-guide add-court-setup-guide`（可與相疊的 change 共用）（結果：在 f5d73da9 跑完整 E2E：recording 17、i18n 131、user-data 64、chromium 240、webkit 227、mobile-chrome 237、mobile-safari 227、404 類 23 全部通過；firefox 224 過 3 失敗，根因是 next dev 的 debug channel 在 Firefox 誤判頁面來自快取而反覆重新載入（對照實驗 24 次中 17 次重載，關閉後 0 次），正式建置沒有這段程式。關閉後 firefox 整段重跑，這 3 個全過，227 過 1 失敗：報分練習點入口後 5 秒內沒有換頁，該測試在第一輪通過，之後重複 16 次與點擊壓測 120 次都無法重現，原因未查明）
- [x] 4.5 目視：320、375 與 1280 寬，中英各一，示意圖文字不重疊、沒有水平捲動；首頁入口（結果：eee95acd 的正式建置以 preview 確認：320、375、1280 寬中英沒有水平捲動，示意圖文字不重疊；首頁入口可點並到達頁面。入口的英文之後縮短，由 f5d73da9 的完整 E2E 涵蓋）
- [x] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；Purpose 不是 TBD；再執行 `land.sh --finish`（結果：已封存；主 spec 檢查隨封存 commit 完成）
