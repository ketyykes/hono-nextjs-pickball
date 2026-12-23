# Tasks: add-live-board-venue-display

> **commit**：RED `test:`、GREEN `feat:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨；起點見 environment.md）
- [x] 1.2 比對前提：`LiveShareQr` 只有一個使用處；`LiveBoardView` 在 `ready` 與 `retrying` 之間不會重新掛載內容（結果：兩項皆相符）

## 2. 版面計算
Depends on: §1

- [ ] 2.1 RED（真紅燈）：新增 `lib/live-board/display-layout.test.ts`（1 個 it）。**預期整檔載入失敗**
- [ ] 2.2 GREEN：依 design D3 新增 `lib/live-board/display-layout.ts`。驗收：1 passed

## 3. 大螢幕模式
Depends on: §2

- [ ] 3.1 RED（真紅燈）：新增 `components/live-board/LiveBoardDisplay.test.tsx`（4 個 it），經 `LiveBoardView` 操作。**預期 4 failed，找不到按鈕**
- [ ] 3.2 GREEN：依 design D1～D5 新增元件、文案，修改 `LiveBoardView`、`LiveShareQr`、`LiveShareSection`。驗收：4 passed；`components/live-board`、`components/matchmaker`、`messages`、`i18n` 全綠；`tsc` 0；ESLint 0
- [ ] 3.3 REFACTOR：檢查新檔；沒有壞味道就註記 skipped

## 4. E2E 與文件
Depends on: §3

- [ ] 4.1 E2E：新增 `tests/e2e/i18n/live-board-display.spec.ts`（2 個 test）。驗收：以 `one.sh` 單獨執行通過
- [ ] 4.2 文件：前端 `CLAUDE.md` 的看板段落加一條

## 5. 審查（coordinator）
Depends on: §4

- [ ] 5.1 文案：兩個翻譯檔與 design 的表逐字比對
- [ ] 5.2 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由

## 6. 驗收、合併與封存（coordinator）
Depends on: §5

- [ ] 6.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-live-board-venue-display offline`
- [ ] 6.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-live-board-venue-display --strict` 0 ERROR
- [ ] 6.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件
- [ ] 6.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-live-board-venue-display add-live-board-venue-display`
- [ ] 6.5 目視：1920×1080 與 1024×768，1、4、8 面場地，中英各一
- [ ] 6.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push
- [ ] 6.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；沒有重複標題；再執行 `land.sh --finish`
