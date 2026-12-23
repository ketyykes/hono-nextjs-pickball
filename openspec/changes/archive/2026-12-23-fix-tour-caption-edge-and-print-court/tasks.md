# Tasks: fix-tour-caption-edge-and-print-court

> **commit**：RED `test:`、GREEN `fix:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> **GREEN 共同驗收**：該組測試全綠、`pnpm -r exec tsc --noEmit` exit 0、改動的前端檔 ESLint 0 errors。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；記錄起點 SHA 與 `--list` 數（結果：工作樹乾淨；起點見 environment.md；--list 1411 個／89 檔）
- [x] 1.2 比對前提：說明文字的 class 為 `max-w-md text-center text-sm text-white/60 short:self-start`；列印區塊的 `guide-figure` 只有兩個 `print-color-adjust` 宣告與 `break-inside`（結果：兩項皆相符）

## 2. 廚房段落的說明文字
Depends on: §1

- [x] 2.1 RED（真紅燈，E2E）：`tests/e2e/i18n/tour.spec.ts` 加 1 個 test。**預期 1 failed**，列出中文 375、390 與英文 375、390、430 寬不足 16px 的行（結果：1 failed，列出中文 375、390 與英文 375、390、430 寬）
- [x] 2.2 GREEN：依 design D1 修改 class。驗收：該 test 通過；`i18n/tour.spec.ts` 與 `specs/tour.spec.ts` 全過；共同驗收（結果：i18n 與五個瀏覽器的 tour、guide-print 共 65 passed；tsc、ESLint 0）

## 3. 球場圖列印
Depends on: §1

- [x] 3.1 RED（真紅燈）：`app/globals.guide-print.test.tsx` 加 1 個 it。**預期 1 failed**（結果：1 failed，找不到 margin-block 宣告）
- [x] 3.2 GREEN：依 design D2 修改 `app/globals.css`。驗收：該檔全綠；共同驗收（結果：globals 相關 7 檔 24 passed；兩條規則併入既有的 guide-figure 區塊，design D2 同步）
- [x] 3.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped，沒有壞味道）

## 4. 審查（coordinator）
Depends on: §2, §3

- [x] 4.1 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：0 critical、1 warning、3 suggestion，全部處理，見 design「審查處置」）

## 5. 驗收、合併與封存（coordinator）
Depends on: §4

- [x] 5.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh fix-tour-caption-edge-and-print-court offline`。前端單元測試比起點多 0 檔、1 個 it（結果：以最末分支執行：前端 407 檔 2162、後端 34／271、核心 17／53，tsc、lint 0 errors，離線 build 通過；＋0 檔＋1 it）
- [x] 5.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate fix-tour-caption-edge-and-print-court --strict` 0 ERROR（結果：valid）
- [x] 5.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件（結果：相符）
- [x] 5.4 token 比對（指令）：與起點的 diff 中，`components/tour/` 新增的 class token 恰為 `min-[375px]:max-md:px-10` 與 `short:px-0`（結果：新增的 token 恰為這兩個，沒有刪除或改寫既有 token）
- [x] 5.5 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/fix-tour-caption-edge-and-print-court fix-tour-caption-edge-and-print-court`；可與下一個 change 一起以最末分支執行（結果：以最末分支 add-tournament-schedules（e9dd7290）執行：1417 個中 1375 passed、42 skipped、0 failed、0 flaky）
- [x] 5.6 目視：375×667 中英的廚房段落；`/` 與 `/en` 以 A4、Letter、邊界 1cm 輸出 PDF，記錄球場圖在第幾頁、同頁還有什麼內容。判定：四份的球場圖所在頁都有其他內容（結果：中文 A4 第 2 頁、中文 Letter 第 2 頁、英文 A4 第 2 頁、英文 Letter 第 3 頁，四份的球場圖所在頁都有其他內容；廚房段落兩側留白正常）
- [x] 5.7 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push（結果：已合併，未 push）
- [x] 5.8 封存檢查：`openspec validate --specs --strict` 0 ERROR；沒有重複標題；再執行 `land.sh --finish`（結果：0 ERROR、沒有重複標題）
