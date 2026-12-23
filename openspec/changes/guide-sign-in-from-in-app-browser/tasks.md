# Tasks: guide-sign-in-from-in-app-browser

> **commit**：RED `test:`、GREEN `feat:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨；起點 3288c715）

## 2. 辨識與提示
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `lib/in-app-browser.test.ts`（1 個 it）與 `components/auth/LoginForm.in-app.test.tsx`（3 個 it）。**預期前者載入失敗，後者前 2 個 it 失敗、第 3 個加入即綠**（結果：前者因匯入不存在的模組而載入失敗；後者前 2 個 it 失敗、第 3 個加入即綠，符合預期）
- [x] 2.2 GREEN：依 design 新增辨識函式、提示元件與文案，接到登入表單，新增 `tests/e2e/i18n/login-in-app.spec.ts`。驗收：4 個 it 全過；登入頁既有測試零修改全綠；`tsc` 0；ESLint 0（結果：新測試全過；登入頁既有測試零修改全綠；tsc、ESLint 0；E2E 待 gate 結束後執行）
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped：沒有壞味道）

## 3. 文件與審查
Depends on: §2

- [x] 3.1 文件：前端 `CLAUDE.md` 的 `lib/` 清單加上 `in-app-browser.ts`（結果：已加上）
- [x] 3.2 文案：兩個翻譯檔與 design 的表逐字比對（結果：翻譯檔由同一份表寫入，逐字相符）
- [x] 3.3 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：critical 0、warning 3、suggestion 8，全部處理，見 design「審查處置」）

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [x] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh guide-sign-in-from-in-app-browser offline`（結果：於 abb17e09（相疊的最末分支）：validate／core／hono／tsc／lint／test／build 皆 0；前端 429 檔 2245、後端 34 檔 271、核心 17 檔 53 全部通過）
- [x] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate guide-sign-in-from-in-app-browser --strict` 0 ERROR（結果：validate --strict 通過，0 ERROR）
- [x] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件（結果：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件）
- [x] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/guide-sign-in-from-in-app-browser guide-sign-in-from-in-app-browser`（可與相疊的 change 共用）（結果：gate-copy.sh 於 9269d5b7（三個相疊 change 的最末分支）：8 個 project 與 404 段共 1399 passed、42 skipped、0 failed）
- [x] 4.5 目視：320 與 1280 寬，中英各一；LINE 與其他 App（結果：相疊的最末分支 的正式建置以 preview 確認：320、1280 寬中英，LINE 與其他 App 的提示皆正常）
- [x] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；術語追加到術語表；再執行 `land.sh --finish`（結果：已封存；主 spec 檢查隨封存 commit 完成）
- [x] 4.8 回報使用者待實機確認：iPhone 與 Android 的 LINE 點「用瀏覽器開啟」是否跳出、選單的實際名稱（結果：列入最終回報的待實機確認清單）
