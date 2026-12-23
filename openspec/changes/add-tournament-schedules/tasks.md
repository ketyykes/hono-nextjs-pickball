# Tasks: add-tournament-schedules

> **標註**：真紅燈＝寫入當下執行必定失敗；「整檔載入失敗」＝模組不存在，0 個 it 執行。
> **commit**：RED `test:`、GREEN `feat:`、REFACTOR `refactor:`（沒有壞味道註記 skipped）、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> **GREEN 共同驗收**：該組測試全綠、`pnpm -r exec tsc --noEmit` exit 0、改動的前端檔 ESLint 0 errors。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點 SHA 記錄到 environment.md（結果：工作樹乾淨；起點見 environment.md）
- [x] 1.2 比對前提：`restingPlayers` 接受任意長度的對戰陣列；`rotation*` 列印規則只依標記、不依頁面；`PrintButton` 可由其他頁使用（結果：三項皆相符）

## 2. 賽程
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `lib/tournament/schedule.test.ts`（3 個 it）。**預期整檔載入失敗**（結果：整檔載入失敗，符合預期）
- [x] 2.2 GREEN：依 design D1 新增 `lib/tournament/schedule.ts`。驗收：3 passed；共同驗收（結果：3 passed）

## 3. 頁面與入口
Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 `app/[locale]/tournament/page.test.tsx`（4 個 it）與 `app/[locale]/rotation/page.tournament-link.test.tsx`（1 個 it）；依 design D5 在 `canonical`、`layout.metadata`、`sitemap` 三個測試加項目。**預期前者整檔載入失敗、後者 1 failed，三個既有檔失敗**（結果：賽程表頁與 canonical、layout.metadata 整檔載入失敗；入口 1 failed；sitemap 1 failed）
- [x] 3.2 GREEN：依 design D2、D4、D5 新增頁面、文案與登記，修改輪轉表頁尾。驗收：上述測試與 `messages`、`i18n`、`app` 全綠；共同驗收（結果：app、messages、i18n、lib/tournament 共 89 檔 235 passed；tsc、ESLint 0；之後改用 NextStepButton，重跑 app 全過）

## 4. 列印
Depends on: §3

- [x] 4.1 RED（真紅燈）：新增 `app/globals.tournament-print.test.ts`（1 個 it）。**預期 1 failed**（結果：1 failed）
- [x] 4.2 GREEN：依 design D3 修改 `app/globals.css`。驗收：`app/globals*` 全綠；共同驗收（結果：globals 相關全過；16 隊英文 Letter 原本 2 頁，縮小字級與間距後 1 頁；名次表寬度少 1px 以免右框線被切）
- [x] 4.3 REFACTOR：檢查新檔；沒有壞味道就註記 skipped（結果：skipped，沒有壞味道）

## 5. E2E 與文件
Depends on: §4

- [x] 5.1 E2E：新增 `tests/e2e/i18n/tournament.spec.ts`（2 個 test），`no-cjk.spec.ts` 加一條路由。驗收：`--list` 比起點多 1 檔、3 個；以 `one.sh` 單獨執行通過（結果：--list 1416 個／90 檔；tournament 與 rotation 共 6 passed。首次執行抓到整頁落到錯誤頁，原因與修正見 fix-rotation-footer-link-crash）
- [x] 5.2 文件：前端 `CLAUDE.md` 加一條（結果：新增一條）

## 6. 審查（coordinator）
Depends on: §5

- [x] 6.1 文案：兩個翻譯檔與 design 的表以腳本逐字比對（結果：逐字相同）
- [x] 6.2 審查後追加（真紅燈）：單淘汰的比分空格、首輪輪空、輪次名稱（結果：1 failed，訊息為輪空清單不符；實作後通過。說明文字的斷言與「分成兩頁」E2E 為 regression guard）
- [x] 6.3 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：0 critical、2 warning、7 suggestion，全部處理，見 design「審查處置」）

## 7. 驗收、合併與封存（coordinator）
Depends on: §6

- [x] 7.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-tournament-schedules offline`。前端單元測試比起點多 4 個檔、9 個 it；`/[locale]/tournament` 為靜態頁（結果：以最末分支執行：前端 407 檔 2162、後端 34／271、核心 17／53，tsc、lint 0 errors，離線 build 通過；＋4 檔＋9 it；/tournament 為靜態頁）
- [x] 7.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-tournament-schedules --strict` 0 ERROR（結果：valid）
- [x] 7.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件（結果：相符）
- [x] 7.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-tournament-schedules add-tournament-schedules`（結果：以最末分支 add-tournament-schedules（e9dd7290）執行：1417 個中 1375 passed、42 skipped、0 failed、0 flaky）
- [x] 7.5 目視：375 與 1280 寬中英、8 隊循環賽與 16 隊單淘汰的 PDF（結果：皆正常；38 份 PDF 都是 1 頁）
- [x] 7.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push（結果：已合併，未 push）
- [x] 7.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；沒有重複標題；再執行 `land.sh --finish`（結果：0 ERROR、沒有重複標題）
