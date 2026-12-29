# Tasks: add-king-court-sign

> **commit**：RED `test:`、GREEN `feat:`／`fix:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨，起點見 environment.md）

## 2. 實作
Depends on: §1

- [x] 2.1 RED（真紅燈）：更新 `components/court-sign/CourtSign.test.tsx`。**預期 3 項失敗**（結果：元件測試 3 項失敗的真紅燈；頁面測試在實作後補上，屬 regression guard）
- [x] 2.2 GREEN：修改元件、頁面與兩個翻譯檔。驗收：`components/court-sign`、`app/[locale]/court-sign`、`messages`、`i18n` 全綠；`tsc` 0；ESLint 0（結果：相關目錄單元測試全綠；tsc 0；ESLint 0）
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped，沒有壞味道）

## 3. 文件與審查
Depends on: §2

- [x] 3.1 文件：沒有新慣例，註記 skipped（結果：skipped，沒有新慣例）
- [x] 3.2 文案：兩個翻譯檔與 design 的表一致（結果：由同一份文案檔產生，並以腳本逐字比對一致）
- [x] 3.3 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：critical 0、warning 2、suggestion 3，全部處理，見 design「審查處置」）

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [x] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-king-court-sign offline`（結果：於 9f29abb8（相疊的最末分支）：validate／core／hono／tsc／lint／test／build 皆 0；前端 469 檔 2394、後端 34 檔 272、核心 17 檔 53 全部通過）
- [x] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-king-court-sign --strict` 0 ERROR（結果：0 ERROR，沒有 WARNING）
- [x] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件（結果：審查時以腳本比對，與 proposal Impact 相符）
- [x] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-king-court-sign add-king-court-sign`（可與相疊的 change 共用）（結果：完整 E2E 於 9f29abb8（相疊的最末分支）：九組 1468 passed、42 skipped、0 failed，含 404 段 23 個全過）
- [x] 4.5 目視：`/court-sign` 選升降場的 320、1280 寬中英，A4 的 PDF（結果：正式建置以 preview 確認 320、1280 寬中英；A4 PDF 中英各一頁）
- [x] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`，再以 `terms.py` 把新用語追加到術語表；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push；新用語已追加到術語表）
- [x] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；Purpose 不是 TBD；再執行 `land.sh --finish`（結果：已封存；主 spec 檢查隨封存 commit 完成）
