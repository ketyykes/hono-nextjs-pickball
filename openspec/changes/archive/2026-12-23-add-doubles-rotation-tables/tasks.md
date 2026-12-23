# Tasks: add-doubles-rotation-tables

> **標註**：真紅燈＝寫入當下執行必定失敗；「整檔載入失敗」＝模組不存在，0 個 it 執行；regression guard＝加入即綠，照實記錄。
> **commit**：RED `test:`、GREEN `feat:`、REFACTOR `refactor:`（沒有壞味道註記 skipped）、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> **GREEN 共同驗收**：該組測試全綠、`pnpm -r exec tsc --noEmit` exit 0、改動的前端檔 ESLint 0 errors。
> 實作期間不執行 E2E，只允許 `--list`。既有測試只能依 design「授權修改的既有測試」修改。以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支為 `change/add-doubles-rotation-tables`、工作樹乾淨；起點 SHA、測試數與 `--list` 記錄到 environment.md（結果：工作樹乾淨；數字見 environment.md）
- [x] 1.2 比對前提，不符時先改文件：i18n 的 MODIFIED 與前一個版本只差雙打輪轉表；`app/sitemap.test.ts` 為 38 個網址；`PrintButton`、`pageMetadata`、`EmptyStage` 與 design 相符（結果：四項皆相符）

## 2. 資料與統計
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `data/rotation/tables.test.ts`（4 個 it）與 `lib/rotation/summary.test.ts`（1 個 it）。**預期兩檔整檔載入失敗**（結果：兩檔整檔載入失敗，符合預期）
- [x] 2.2 GREEN：新增 `data/rotation/tables.ts` 與 `lib/rotation/summary.ts`。驗收：5 passed；共同驗收（結果：5 passed）

## 3. 頁面、列印與入口
Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 `app/[locale]/rotation/page.test.tsx`（4 個 it）、`app/globals.rotation-print.test.ts`（1 個 it）、`components/matchmaker/EmptyStage.rotation.test.tsx`（1 個 it）；`canonical.test.ts`、`sitemap.test.ts` 依授權範圍加入新路由。**預期 `page.test.tsx`、`canonical.test.ts` 整檔載入失敗；其餘三檔各 1 failed**（結果：兩檔整檔載入失敗、其餘三檔各 1 failed，符合預期）
- [x] 3.2 GREEN：依 design D3～D5 與文案表實作；`layout.metadata.test.ts` 加一筆（regression guard）。驗收：3.1 全綠；`app`、`i18n`、`messages`、`components/matchmaker` 目錄全綠；共同驗收（結果：`app`、`i18n`、`messages` 85 檔 224 passed，`components/matchmaker` 62 檔 323 passed；tsc、ESLint 0）
- [x] 3.3 REFACTOR：檢查新檔；沒有壞味道就註記 skipped（結果：skipped，沒有壞味道）

## 4. E2E 與文件
Depends on: §3

- [x] 4.1 E2E 驗收（合併前 gate）：新增 `tests/e2e/i18n/rotation.spec.ts`（3 個 test）；`no-cjk.spec.ts` 加 `/en/rotation`。驗收：`--list` 比 1.1 多 4 個 test、1 個檔（結果：1408 個／88 檔，多 4 個、1 檔（審查後加 1 個））
- [x] 4.2 文件：依 design D5 修改 `CLAUDE.md`（結果：新增一條）

## 5. 審查（coordinator）
Depends on: §4

- [x] 5.1 文案與資料：21 個 key 以腳本與 design 逐字比對；另以獨立的 Python 腳本統計 15 張表，數字與 design D1 相同（結果：文案逐字相同（`metaTitle` 含 `|`，人工核對）；獨立 Python 腳本統計 15 張表，輪數、上場數、對手、四人組、連續休息與沒同場組數皆與 design D1 相同）
- [x] 5.2 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：獨立審查 2 critical、5 warning、6 suggestion，處置見 design D6）

## 6. 驗收、合併與封存（coordinator）
Depends on: §5

- [x] 6.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-doubles-rotation-tables offline`。tsc 皆 0；lint 不多於起點；前端單元測試比起點多 5 個檔、12 個 it；`/[locale]/rotation` 為靜態頁、預產 2 頁（結果：以含全部 13 項的最末分支執行（c0147426，之後只再改 E2E 與文件）：tsc、lint 0 error；前端 402 檔 2151、後端 34 檔 271、核心 17 檔 53 全過；離線 OpenNext build 成功）
- [x] 6.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-doubles-rotation-tables --strict` 0 ERROR、0 WARNING（結果：validate --strict 通過，0 ERROR、0 WARNING）
- [x] 6.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件；delta 新增的測試名稱以 `git grep -cF` 各在對應檔案恰一次（結果：改動檔案皆列於本 change 文件，測試名稱對得上，git diff --check 乾淨）
- [x] 6.4 verify：critical、warning、suggestion 全部處理或記錄理由；有修改程式碼時重跑 6.1（結果：獨立審查的 critical、warning、suggestion 都已處理或記錄理由，見 design「審查處置」）
- [x] 6.5 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-doubles-rotation-tables add-doubles-rotation-tables`；失敗先判斷是否為產品錯誤，疑似負載者單獨重跑並記錄（結果：2026-12-23 以含全部 13 項的最末分支執行完整 gate：recording、i18n、user-data、chromium、mobile-chrome 全過；webkit、mobile-safari 各 1 個焦點外框為測試按 Tab 捲離首屏，修正後五個瀏覽器各 3 次通過；firefox 2 個為開發伺服器 JS 檔載入失敗，單獨重跑通過；404 類的 500 是複本放在 /tmp 造成，改在家目錄重跑三輪後 500 為 0 次，結果 22、23、21／23，其餘 3 次失敗為開發伺服器重新編譯 404 頁時 JS 檔傳輸中斷，每個測試都至少通過 2 次）
- [x] 6.6 preview：中英頁皆 200，`/sitemap.xml` 有 40 個 `<loc>`；目視 375 寬、桌機與 8 人、13 人的 PDF；記錄 HTML 壓縮後大小（結果：以含全部 13 項的最末分支一次驗證（c0147426 的正式建置）：38 個頁面皆 200，不存在的網址皆 404，網站地圖 42 個網址，無頁面錯誤。目視 375 寬中英展開 8 人表，13 人的 A4 與 Letter PDF 皆一頁；HTML 壓縮後中文 15.7 KB、英文 15.1 KB。）
- [x] 6.7 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh add-doubles-rotation-tables "新增雙打輪轉表"`；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 6.8 封存檢查：`openspec validate --specs --strict` 0 ERROR；沒有重複標題；補上主 spec 的 Purpose；design「新增翻譯用語」1 列追加到術語表；再執行 `land.sh --finish add-doubles-rotation-tables`（結果：已封存；主 spec 檢查、Purpose 與術語表隨封存 commit 完成）
- [x] 6.9 回報使用者（不阻擋合併）：請下次打球時試用一張表（結果：列入本次工作的最終回報）
