# Tasks: fix-tour-short-landscape-clipping

> **commit**：RED `test:`、GREEN `fix:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨；起點見 environment.md）
- [x] 1.2 量測現況與候選修法，結果寫入 proposal 與 design（結果：現況與修法皆量測 11 種橫放尺寸）

## 2. 修正
Depends on: §1

- [x] 2.1 RED（真紅燈）：`LANDSCAPE_VIEWPORTS` 加 640×290。**預期英文 1 failed**（結果：英文 1 failed，列出球場大小的標題上緣在 39（stage 上緣 56）；檢查在第一個不合格的段落就停，其餘兩段以 proposal 的量測為準。中文差 1px，在容許誤差內而通過）
- [x] 2.2 GREEN：依 design D1、D2 修改三個 stage。驗收：中英 `tour.spec.ts` 全過；`components/tour` 單元測試全綠；`tsc` 0；ESLint 0（結果：i18n 與 chromium 的 tour 測試全過；單元 84 passed；tsc、ESLint 0）

## 3. 審查（coordinator）
Depends on: §2

- [x] 2.3 審查後修改：改用 auto margin，重跑 2.2 的驗收（結果：i18n、chromium、firefox、webkit 的 tour 測試 36 passed；單元 84 passed；tsc、ESLint 0）
- [x] 3.1 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：0 critical、2 warning、4 suggestion，全部處理，見 design「審查處置」）

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [x] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh fix-tour-short-landscape-clipping offline`；可與下一個 change 一起以最末分支執行（結果：六個 change 依序相疊，在最末的 91b4a32d 一次驗收：validate／core／hono／tsc／build 皆 0，lint 0 errors、2 warnings（既有）；前端 417 檔 2191、後端 34 檔 271、核心 17 檔 53 全部通過）
- [x] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate fix-tour-short-landscape-clipping --strict` 0 ERROR（結果：validate --strict 通過，0 ERROR）
- [x] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件；`components/tour/` 新增的 class token 都以 `short:` 開頭，沒有刪除既有 token（結果：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件；components/tour 只新增 short: 開頭的 class）
- [x] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh`；可與下一個 change 一起以最末分支執行（結果：在 91b4a32d 跑完整 E2E：recording 17、i18n 130、user-data 64、chromium 238、webkit 225、mobile-chrome 235、404 類 23 全部通過；firefox 223 過 2 失敗、mobile-safari 224 過 1 失敗，三者都是開發伺服器的 script chunk 載入失敗，同版本單獨重跑 firefox 18/18、mobile-safari 2/2 通過）
- [x] 4.5 目視：640×290 與 844×390 的三段，中英各一（結果：91b4a32d 的正式建置以 preview 確認：640×290 與 844×390 中英的內容完整，沒有被導覽列遮住）
- [x] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；沒有重複標題；再執行 `land.sh --finish`（結果：已封存；主 spec 檢查隨封存 commit 完成）
