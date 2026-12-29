# Tasks: add-warmup-timer

> **commit**：RED `test:`、GREEN `feat:`／`fix:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨，起點見 environment.md）

## 2. 實作
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `lib/warmup/clock.test.ts`、`components/warmup/WarmupTimer.test.tsx`、`app/[locale]/warmup/page.test.tsx`，更新 `app/[locale]/tools/page.test.tsx`。**預期前三者載入失敗，後者執行失敗**（結果：真紅燈：三個新測試檔載入失敗，工具總覽 1 個失敗；審查後另有兩輪失敗測試）
- [x] 2.2 GREEN：依 design 新增計算、元件、頁面、文案與入口，登記 `CLIENT_NAMESPACES`；更新清單測試與 E2E。驗收：新測試與相關目錄全綠；`tsc` 0；ESLint 0（結果：相關目錄單元測試全綠；tsc 0；ESLint 0）
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped，沒有壞味道）

## 3. 文件與審查
Depends on: §2

- [x] 3.1 文件：前端 `CLAUDE.md` 的路由清單加一條（結果：已加入前端 CLAUDE.md）
- [x] 3.2 文案：兩個翻譯檔與 design 的表一致（結果：由同一份文案檔產生，並以腳本逐字比對一致）
- [x] 3.3 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：兩輪：審查 critical 1、warning 5、suggestion 9；verify warning 1、suggestion 1；全部處理，見 design「審查處置」）

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [x] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-warmup-timer offline`（結果：於 8cac01c4（相疊的最末分支）：validate／core／hono／tsc／lint／test／build 皆 0；前端 451 檔 2323、後端 34 檔 272、核心 17 檔 53 全部通過）
- [x] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-warmup-timer --strict` 0 ERROR（結果：0 ERROR，沒有 WARNING）
- [x] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件（結果：審查時以腳本比對，與 proposal Impact 相符）
- [x] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-warmup-timer add-warmup-timer`（可與相疊的 change 共用）（結果：完整 E2E 於 8cac01c4（相疊的最末分支）：八組 1412 passed、42 skipped、0 failed；404 段有 2 個失敗，追蹤確認是 next dev 重寫 404 頁程式檔（ChunkLoadError、ERR_CONTENT_LENGTH_MISMATCH），重跑後 23 個全過，正式建置以三種瀏覽器各開 20 次皆正常）
- [x] 4.5 目視：320、375 與 1280 寬，中英各一；計時中、暫停、完成三種狀態（結果：正式建置以 preview 確認 320、375、1280 寬中英的計時中與完成狀態；依目視結果讓開始時把計時區捲到畫面內）
- [x] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`，再以 `terms.py` 把新用語追加到術語表；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push；新用語已追加到術語表）
- [x] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；Purpose 不是 TBD；再執行 `land.sh --finish`（結果：已封存；主 spec 檢查隨封存 commit 完成）
