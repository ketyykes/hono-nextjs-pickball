# Tasks: serve-site-cjk-subset

> **commit**：RED `test:`、GREEN `feat:`／`fix:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [ ] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md

## 2. 實作
Depends on: §1

- [ ] 2.1 RED（真紅燈）：新增 `app/site-fonts/site-fonts.test.ts`（3 個 it）。**預期順序比對失敗，另兩個因檔案不存在而失敗**
- [ ] 2.2 GREEN：依 design 新增腳本、字型與樣式表，在 `fonts.ts` 匯入；加 E2E。驗收：新測試與 `app/fonts.test.ts`、`i18n` 全綠；`tsc` 0；ESLint 0
- [ ] 2.3 REFACTOR：沒有壞味道就註記 skipped

## 3. 文件與審查
Depends on: §2

- [ ] 3.1 文件：前端 `CLAUDE.md` 的字型慣例
- [ ] 3.2 文案：沒有變更，註記 skipped
- [ ] 3.3 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [ ] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh serve-site-cjk-subset offline`
- [ ] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate serve-site-cjk-subset --strict` 0 ERROR
- [ ] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件
- [ ] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/serve-site-cjk-subset serve-site-cjk-subset`（可與相疊的 change 共用）
- [ ] 4.5 目視：（指令）變更前後的正式建置各截全頁圖逐一比對，並重新量測各頁下載量
- [ ] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`，再以 `terms.py` 把新用語追加到術語表；不 push
- [ ] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；Purpose 不是 TBD；再執行 `land.sh --finish`
