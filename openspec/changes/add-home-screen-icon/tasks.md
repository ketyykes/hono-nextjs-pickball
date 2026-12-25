# Tasks: add-home-screen-icon

> **commit**：RED `test:`、GREEN `feat:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨，起點見 environment.md）

## 2. 圖示與名稱
Depends on: §1

- [x] 2.1 RED（真紅燈）：`app/[locale]/layout.metadata.test.ts` 新增 1 個 it，新增 `app/home-screen-icon.test.ts`（1 個 it）。**預期前者斷言失敗，後者讀不到檔案**（結果：真紅燈：metadata 斷言失敗，圖示檔讀不到）
- [x] 2.2 GREEN：依 design 新增產圖腳本、圖示、文案與 metadata；新增 E2E。驗收：新測試全綠；`app`、`messages`、`i18n` 全綠；`tsc` 0；ESLint 0（結果：app、messages、i18n 共 266 passed；tsc 0；ESLint 0）
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped，沒有壞味道）

## 3. 文件與審查
Depends on: §2

- [x] 3.1 文件：前端 `CLAUDE.md` 記下圖示的產生方式與不宣告網頁 App 的原因（結果：已記下產生方式與不宣告網頁 App 的原因）
- [x] 3.2 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：critical 0、warning 3、suggestion 5 全部處理，見 design「審查處置」）

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [x] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-home-screen-icon offline`（結果：於 83e6205b（相疊的最末分支）：validate／core／hono／tsc／lint／test／build 皆 0；前端 441 檔 2277、後端 34 檔 272、核心 17 檔 53 全部通過）
- [x] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-home-screen-icon --strict` 0 ERROR（結果：validate --strict 通過，0 ERROR）
- [x] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件（結果：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件）
- [x] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-home-screen-icon add-home-screen-icon`（可與相疊的 change 共用）（結果：完整 E2E 於 83e6205b（相疊的最末分支）：1413 passed、42 skipped；404 段 1 個失敗為 next dev 重寫 404 頁程式檔（ERR_CONTENT_LENGTH_MISMATCH），整批重跑 23 passed，正式建置以三種瀏覽器各開 20 次皆正常）
- [x] 4.5 目視：圖示原尺寸與縮小到 60px（結果：圖示原尺寸與縮小到 60px 皆清楚）
- [x] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；再執行 `land.sh --finish`（結果：已封存；主 spec 檢查隨封存 commit 完成）
