# Tasks: add-rules-cheatsheet

> **標註**：真紅燈＝寫入當下執行必定失敗；「整檔載入失敗」＝模組不存在，0 個 it 執行；regression guard＝加入即綠，照實記錄。
> **commit**：RED `test:`、GREEN `feat:`、REFACTOR `refactor:`（沒有壞味道註記 skipped）、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> **GREEN 共同驗收**：該組測試全綠、`pnpm -r exec tsc --noEmit` exit 0、改動的前端檔 ESLint 0 errors。
> 實作期間不執行 E2E，只允許 `--list`。既有測試只能依 design「授權修改的既有測試」修改。以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支為 `change/add-rules-cheatsheet`、工作樹乾淨；起點 SHA 與測試數、`--list`、lint、spec 警告記錄到 environment.md（結果：工作樹乾淨；數字見 environment.md，全套由前一個 change 的 accept 執行）
- [x] 1.2 比對前提，不符時先改文件：兩條 MODIFIED 與前一個 change 的現文只差速查表；`app/sitemap.test.ts` 為 36 個網址；`requestPrint`、`qrMatrix`、`absoluteUrlFor`、`pageMetadata` 與 design 相符（結果：四項皆相符）

## 2. 文案與列印按鈕
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `messages/cheatsheet-rules.test.ts`，1 個 it：「速查表的關鍵規則敘述正確」。**預期 1 failed**（結果：1 failed，沒有 `cheatsheet`，符合預期）
- [x] 2.2 GREEN：兩個翻譯檔依 design 加入 `cheatsheet` 42 個 key。驗收：1 passed；`messages`、`i18n` 目錄全綠；共同驗收（結果：1 passed；`messages`、`i18n` 82 passed）
- [x] 2.3 RED（真紅燈）：新增 `components/cheatsheet/PrintButton.test.tsx`，2 個 it：「按下後呼叫列印，成功時沒有提示」「無法列印時提示改用瀏覽器選單，之後成功則清除」。**預期整檔載入失敗**（結果：整檔載入失敗，符合預期）
- [x] 2.4 GREEN：依 design D1 新增 `components/cheatsheet/PrintButton.tsx`。驗收：2 passed；共同驗收（結果：2 passed）

## 3. 頁面與列印
Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 `app/[locale]/cheatsheet/page.test.tsx`，4 個 it：「速查表依序列出七個區塊，並各連回指南的對應段落」「英文速查表不含中日韓字元」「速查表的標題、描述與主要網址依語系產生且開放索引」「紙本頁首有本頁的正式站網址與 QR code」；`canonical.test.ts`、`sitemap.test.ts` 依授權範圍加入新路由。**預期 `page.test.tsx`、`canonical.test.ts` 整檔載入失敗；`sitemap.test.ts` 1 failed**（結果：兩檔整檔載入失敗、`sitemap.test.ts` 1 failed，符合預期）
- [x] 3.2 GREEN：依 design D1、D2、D4 新增 `PageQrCode.tsx`、`page.tsx`，修改 `i18n/seo.ts`、`i18n/page-metadata.ts`；`layout.metadata.test.ts` 加一筆（regression guard）。驗收：3.1 三檔全綠；`app`、`i18n` 目錄全綠；共同驗收（結果：`app`、`i18n`、`components/cheatsheet` 76 檔 192 passed；tsc、ESLint 0）
- [x] 3.3 RED（真紅燈）：新增 `app/globals.cheatsheet-print.test.ts`，1 個 it：「速查表列印時固定兩欄、顯示網址與 QR code 並隱藏導覽列」。**預期 1 failed**（結果：1 failed，找不到頁尾規則，符合預期）
- [x] 3.4 GREEN：依 design D3 修改 `app/globals.css`。驗收：1 passed；既有列印守門測試不改即綠（結果：1 passed；測試先移除註解才找得到真正的列印區塊，修正後再確認拿掉規則會轉紅）
- [x] 3.5 REFACTOR：檢查三個新檔；沒有壞味道就註記 skipped（結果：文案測試去掉多餘的轉型，其餘無壞味道）

## 4. 首頁入口
Depends on: §3

- [x] 4.1 RED（真紅燈）：新增 `app/[locale]/page.cheatsheet-link.test.tsx`，1 個 it：「首頁在球場段落之前提供速查表連結，列印時不顯示」。**預期 1 failed**（結果：1 failed，找不到連結，符合預期）
- [x] 4.2 GREEN：依 design D4 修改 `app/[locale]/page.tsx`。首頁中文快照先執行確認差異只有入口文字，再以 `-u` 更新該單一檔案，同一個 commit。驗收：1 passed；`app`、`components/guide` 目錄全綠；共同驗收（結果：1 passed；快照差異只有入口文字；`app`、`components/guide`、`messages`、`i18n` 全綠）

## 5. E2E 與文件
Depends on: §4

- [x] 5.1 E2E 驗收（合併前 gate）：新增 `tests/e2e/i18n/cheatsheet.spec.ts`（「中英文速查表以 A4 與 Letter 都印成一頁」「從首頁進入速查表，手機寬度不溢出」）；`no-cjk.spec.ts` 的 `ROUTES` 加 `/en/cheatsheet`。驗收：`--list` 比 1.1 多 3 個 test、1 個檔（結果：1403 個／87 檔，多 3 個、1 檔）
- [x] 5.2 文件：依 design D5 修改 `CLAUDE.md`（結果：新增一條）

## 6. 審查（coordinator）
Depends on: §5

- [x] 6.1 文案：兩個翻譯檔的 42 個 key 以腳本與 design 逐字比對；每一句對照首頁指南與 2026 規則書，濃縮後意思不變（結果：逐字相同；審查對照指南與規則書，4 處改寫，見 design D6）
- [x] 6.2 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：1 critical、6 warning、9 suggestion 全部處理，見 design D6）

## 7. 驗收、合併與封存（coordinator）
Depends on: §6

- [x] 7.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-rules-cheatsheet offline`。tsc 皆 0；lint 不多於 1.1；前端單元測試全綠且比 1.1 多 5 個檔、10 個 it；`/[locale]/cheatsheet` 為靜態頁、預產 2 頁（結果：以含全部 13 項的最末分支執行（c0147426，之後只再改 E2E 與文件）：tsc、lint 0 error；前端 402 檔 2151、後端 34 檔 271、核心 17 檔 53 全過；離線 OpenNext build 成功）
- [x] 7.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-rules-cheatsheet --strict` 0 ERROR、0 WARNING（結果：validate --strict 通過，0 ERROR、0 WARNING）
- [x] 7.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件；delta 新增的測試名稱以 `git grep -cF` 各在對應檔案恰一次（結果：改動檔案皆列於本 change 文件，測試名稱對得上，git diff --check 乾淨）
- [x] 7.4 verify：critical、warning、suggestion 全部處理或記錄理由；有修改程式碼時重跑 7.1（結果：獨立審查的 critical、warning、suggestion 都已處理或記錄理由，見 design「審查處置」）
- [x] 7.5 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-rules-cheatsheet add-rules-cheatsheet`；失敗先判斷是否為產品錯誤，疑似負載者單獨重跑並記錄（結果：2026-12-23 以含全部 13 項的最末分支執行完整 gate：recording、i18n、user-data、chromium、mobile-chrome 全過；webkit、mobile-safari 各 1 個焦點外框為測試按 Tab 捲離首屏，修正後五個瀏覽器各 3 次通過；firefox 2 個為開發伺服器 JS 檔載入失敗，單獨重跑通過；404 類的 500 是複本放在 /tmp 造成，改在家目錄重跑三輪後 500 為 0 次，結果 22、23、21／23，其餘 3 次失敗為開發伺服器重新編譯 404 頁時 JS 檔傳輸中斷，每個測試都至少通過 2 次）
- [x] 7.6 preview：`/cheatsheet`、`/en/cheatsheet` 皆 200，`/sitemap.xml` 有 38 個 `<loc>`；目視 375 寬、桌機與四份 PDF；解碼 QR code 確認網址；記錄 client JS 增量（結果：以含全部 13 項的最末分支一次驗證（c0147426 的正式建置）：38 個頁面皆 200，不存在的網址皆 404，網站地圖 42 個網址，無頁面錯誤。目視 375 寬與四份 PDF，皆一頁；四份印出的 QR code 解碼後網址正確。）
- [x] 7.7 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh add-rules-cheatsheet "新增規則速查表"`；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 7.8 封存檢查：`openspec validate --specs --strict` 的 ERROR 與 WARNING 不多於 1.1；`rules-cheatsheet` 為 2 條 Requirement、11 個 Scenario；沒有重複標題；補上主 spec 的 Purpose（結果：已封存；主 spec 檢查、Purpose 與術語表隨封存 commit 完成）
- [x] 7.9 術語：design「新增翻譯用語」1 列追加到 `docs/i18n-runbook-l1-l9.md`「術語表」；再執行 `land.sh --finish add-rules-cheatsheet`（結果：已封存；主 spec 檢查、Purpose 與術語表隨封存 commit 完成）
- [x] 7.10 回報使用者（不阻擋合併）：請看過文案並用自己的印表機印一張（結果：列入本次工作的最終回報）
