# Tasks: fix-guide-text-legibility

> **commit**：RED `test:`、GREEN `fix:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨；起點見 environment.md）

## 2. 文字可讀性
Depends on: §1

- [x] 2.1 RED（真紅燈）：`CourtDiagram.test.tsx` 1 個 it、`components/tour/text-contrast.test.ts` 2 個 it、`appearance.spec.ts` 2 個 test。**預期單元 1 failed 加整檔載入失敗（常數尚未匯出），E2E（chromium）2 failed**（結果：單元 3 failed（球場圖文字色、過淡的白字、常數不存在），E2E chromium 2 failed（粗體為深色、「球網」6.35px），皆符合預期）
- [x] 2.2 GREEN：依 design 修改。驗收：上述測試全過；`components/guide`、`components/tour`、`app` 全綠；`tsc` 0；ESLint 0；首頁快照不變（結果：單元 components/guide、components/tour、app 共 282 passed；E2E 五個 project 加列印共 20 passed；首頁快照不變；tsc、ESLint 0）
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped：沒有壞味道）

## 3. 審查（coordinator）
Depends on: §2

- [x] 3.1 重新掃描全站文字對比，只剩裝飾與誤報（結果：6,113 個元素，只剩章節大數字與疊在深色底上的「跳過」按鈕）
- [x] 3.2 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：critical 0、warning 2、suggestion 7，全部處理，見 design「審查處置」）

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [ ] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh fix-guide-text-legibility offline`
- [ ] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate fix-guide-text-legibility --strict` 0 ERROR
- [ ] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件
- [ ] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/fix-guide-text-legibility fix-guide-text-legibility`（與相疊的 change 共用）
- [ ] 4.5 目視：首頁球場圖 320、375、1280 寬中英；計分提示卡；互動體驗三段；列印預覽的提示卡
- [ ] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push
- [ ] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；沒有重複標題；再執行 `land.sh --finish`
