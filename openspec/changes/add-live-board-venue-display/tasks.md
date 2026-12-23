# Tasks: add-live-board-venue-display

> **commit**：RED `test:`、GREEN `feat:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨；起點見 environment.md）
- [x] 1.2 比對前提：`LiveShareQr` 只有一個使用處；`LiveBoardView` 在 `ready` 與 `retrying` 之間不會重新掛載內容（結果：兩項皆相符）

## 2. 版面計算
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `lib/live-board/display-layout.test.ts`（1 個 it）。**預期整檔載入失敗**（結果：整檔載入失敗）
- [x] 2.2 GREEN：依 design D3 新增 `lib/live-board/display-layout.ts`。驗收：1 passed（結果：1 passed）

## 3. 大螢幕模式
Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 `components/live-board/LiveBoardDisplay.test.tsx`（4 個 it），經 `LiveBoardView` 操作。**預期 4 failed，找不到按鈕**（結果：4 failed，翻譯與按鈕都還不存在）
- [x] 3.2 GREEN：依 design D1～D5 新增元件、文案，修改 `LiveBoardView`、`LiveShareQr`、`LiveShareSection`。驗收：4 passed；`components/live-board`、`components/matchmaker`、`messages`、`i18n` 全綠；`tsc` 0；ESLint 0（結果：相關 454 passed；tsc、ESLint 0）
- [x] 3.3 REFACTOR：檢查新檔；沒有壞味道就註記 skipped（結果：名單與場地的名字樣式不同，拆成兩個元件；略過損壞序號的邏輯抽成 pickPlayers）

## 4. E2E 與文件
Depends on: §3

- [x] 4.1 E2E：新增 `tests/e2e/i18n/live-board-display.spec.ts`（2 個 test）。驗收：以 `one.sh` 單獨執行通過（結果：2 passed；首次執行發現名單的色塊把 QR code 擠出 1280×720，已改為純文字）
- [x] 4.2 文件：前端 `CLAUDE.md` 的看板段落加一條（結果：新增一條，QR code 段落補一句）

## 5. 審查（coordinator）
Depends on: §4

- [x] 5.1 文案：兩個翻譯檔與 design 的表逐字比對（結果：逐字相同）
- [x] 5.2 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：1 critical、4 warning、9 suggestion，處理結果見 design「審查處置」）

## 6. 驗收、合併與封存（coordinator）
Depends on: §5

- [x] 6.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-live-board-venue-display offline`（結果：六個 change 依序相疊，在最末的 91b4a32d 一次驗收：validate／core／hono／tsc／build 皆 0，lint 0 errors、2 warnings（既有）；前端 417 檔 2191、後端 34 檔 271、核心 17 檔 53 全部通過）
- [x] 6.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-live-board-venue-display --strict` 0 ERROR（結果：validate --strict 通過，0 ERROR）
- [x] 6.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件（結果：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件）
- [x] 6.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-live-board-venue-display add-live-board-venue-display`（結果：在 91b4a32d 跑完整 E2E：recording 17、i18n 130、user-data 64、chromium 238、webkit 225、mobile-chrome 235、404 類 23 全部通過；firefox 223 過 2 失敗、mobile-safari 224 過 1 失敗，三者都是開發伺服器的 script chunk 載入失敗，同版本單獨重跑 firefox 18/18、mobile-safari 2/2 通過）
- [x] 6.5 目視：1920×1080 與 1024×768，1、4、8 面場地，中英各一（結果：91b4a32d 的正式建置以 preview 確認：1920×1080 的 4、8 面，1280×720 的 8 面，1024×768 的 1 面與 768×1024 的 4 面，中英皆完整顯示）
- [x] 6.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 6.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；沒有重複標題；再執行 `land.sh --finish`（結果：已封存；主 spec 檢查隨封存 commit 完成）
