# Tasks: add-player-recap-card

> **commit**：RED `test:`、GREEN `feat:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨；起點 15028717）

## 2. 統計、圖片與視窗
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `lib/matchmaker/player-recap.test.ts`、`lib/matchmaker/player-recap-scene.test.ts`、`components/matchmaker/PlayerRecapDialog.test.tsx`（各 3 個 it）。**預期三檔都載入失敗**（結果：三檔皆因匯入不存在的模組而載入失敗，符合預期）
- [x] 2.2 GREEN：抽出 `layoutRecap` 與 `RecapImagePreview`，依 design 新增統計、版面、視窗與文案，接到本機與雲端統計頁，新增 `tests/e2e/i18n/player-recap.spec.ts`。驗收：新測試 9 passed；今日戰報與統計頁的既有測試零修改全綠；`tsc` 0；ESLint 0（結果：新測試 9 passed；今日戰報與統計頁的既有測試零修改全綠；tsc、ESLint 0；E2E 待 gate 結束後執行）
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped：沒有壞味道）

## 3. 文件與審查
Depends on: §2

- [x] 3.1 文件：前端 `CLAUDE.md` 的今日戰報圖片一節補上個人戰績（結果：已補上）
- [x] 3.2 文案：兩個翻譯檔與 design 的表逐字比對（結果：翻譯檔由同一份表寫入，逐字相符）
- [x] 3.3 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：critical 0、warning 6、suggestion 7；除午夜邊界不處理外全部處理，見 design「審查處置」）

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [x] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-player-recap-card offline`（結果：於 abb17e09（相疊的最末分支）：validate／core／hono／tsc／lint／test／build 皆 0；前端 429 檔 2245、後端 34 檔 271、核心 17 檔 53 全部通過）
- [x] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-player-recap-card --strict` 0 ERROR（結果：validate --strict 通過，0 ERROR）
- [x] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件（結果：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件）
- [x] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-player-recap-card add-player-recap-card`（可與相疊的 change 共用）（結果：gate-copy.sh 於 9269d5b7（三個相疊 change 的最末分支）：8 個 project 與 404 段共 1399 passed、42 skipped、0 failed）
- [x] 4.5 目視：375 與 1280 寬，中英各一；顯示與隱藏姓名；一場都沒贏的球員（結果：相疊的最末分支 的正式建置以 preview 確認：375、1280 寬中英，顯示與隱藏姓名、沒有獲勝的球員皆正常）
- [x] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；Purpose 不是 TBD；再執行 `land.sh --finish`（結果：已封存；主 spec 檢查隨封存 commit 完成）
