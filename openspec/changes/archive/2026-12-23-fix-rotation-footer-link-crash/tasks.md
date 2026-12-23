# Tasks: fix-rotation-footer-link-crash

> **commit**：RED `test:`、GREEN `fix:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨；起點見 environment.md）
- [x] 1.2 量測現況：正式建置載入輪轉表頁，記錄落到錯誤頁的次數（結果：198 次皆為 0：Chromium 50、Chromium CPU 降速 50、WebKit 50、慢速網路 48）

## 2. 修正
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `app/server-as-child.test.ts`（1 個 it）。**預期 1 failed，列出 `app/[locale]/rotation/page.tsx`**（結果：1 failed，列出 [locale]/rotation/page.tsx）
- [x] 2.2 GREEN：依 design D1 新增元件並改用。驗收：該測試與 `app/[locale]/rotation` 全綠；`tsc` 0；ESLint 0（結果：5 passed；tsc、ESLint 0）
- [x] 2.3 regression guard：`tests/e2e/i18n/rotation.spec.ts` 加 1 個 test。驗收：以 `one.sh` 單獨執行通過（結果：rotation.spec.ts 4 個全過，兩語系各開啟 5 次皆正常；加入即綠）
- [x] 2.4 文件：`CLAUDE.md` 該條規範補上可共用的元件與守門測試（結果：規範補上共用元件與守門測試）

## 3. 審查（coordinator）
Depends on: §2

- [x] 2.5 審查後追加（真紅燈）：守門擴大到 `components/`、忽略註解，it 改名；`HeroTourCta.tsx` 補宣告；E2E 改為等 React 接管並檢查標題與 console（結果：1 failed，恰列出 `components/guide/HeroTourCta.tsx`；補宣告後通過）
- [x] 3.1 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：0 critical、1 warning、3 suggestion，全部處理，見 design「審查處置」）

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [x] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh fix-rotation-footer-link-crash offline`；可與下一個 change 一起以最末分支執行（結果：以最末分支執行：前端 407 檔 2162、後端 34／271、核心 17／53，tsc、lint 0 errors，離線 build 通過；＋1 檔＋1 it）
- [x] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate fix-rotation-footer-link-crash --strict` 0 ERROR（結果：valid）
- [x] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件（結果：相符）
- [x] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh`；可與下一個 change 一起以最末分支執行（結果：以最末分支 add-tournament-schedules（e9dd7290）執行：1417 個中 1375 passed、42 skipped、0 failed、0 flaky）
- [x] 4.5 目視：輪轉表頁尾按鈕與修改前相同（結果：與修改前相同；正式建置 120 次載入皆正常）
- [x] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push（結果：已合併，未 push）
- [x] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；沒有重複標題；再執行 `land.sh --finish`（結果：0 ERROR、沒有重複標題）
