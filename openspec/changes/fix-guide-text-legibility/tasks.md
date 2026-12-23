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

- [x] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh fix-guide-text-legibility offline`（結果：四個 change 依序相疊，在最末的 f5d73da9 一次驗收：validate／core／hono／tsc／build 皆 0，lint 0 errors、2 warnings（既有）；前端 419 檔 2205、後端 34 檔 271、核心 17 檔 53 全部通過）
- [x] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate fix-guide-text-legibility --strict` 0 ERROR（結果：validate --strict 通過，0 ERROR）
- [x] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件（結果：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件）
- [x] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/fix-guide-text-legibility fix-guide-text-legibility`（與相疊的 change 共用）（結果：在 f5d73da9 跑完整 E2E：recording 17、i18n 131、user-data 64、chromium 240、webkit 227、mobile-chrome 237、mobile-safari 227、404 類 23 全部通過；firefox 224 過 3 失敗，根因是 next dev 的 debug channel 在 Firefox 誤判頁面來自快取而反覆重新載入（對照實驗 24 次中 17 次重載，關閉後 0 次），正式建置沒有這段程式。關閉後 firefox 整段重跑，這 3 個全過，227 過 1 失敗：報分練習點入口後 5 秒內沒有換頁，該測試在第一輪通過，之後重複 16 次與點擊壓測 120 次都無法重現，原因未查明）
- [x] 4.5 目視：首頁球場圖 320、375、1280 寬中英；計分提示卡；互動體驗三段；列印預覽的提示卡（結果：f5d73da9 的正式建置以 preview 確認：球場圖 320、375、1280 寬中英、計分提示卡與其列印、互動體驗的場地與廚房段落正常；玩家成長段落只改不透明度，由單元測試與對比掃描確認）
- [x] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；沒有重複標題；再執行 `land.sh --finish`（結果：已封存；主 spec 檢查隨封存 commit 完成）
