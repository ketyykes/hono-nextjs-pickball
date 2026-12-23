# Tasks: accept-roll-call-names-ending-in-digits

> **commit**：RED `test:`、GREEN `fix:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨；起點見 environment.md）

## 2. 解析規則
Depends on: §1

- [x] 2.1 RED（真紅燈）：`lib/matchmaker/roll-call.test.ts`、`lib/matchmaker/roll-call.preview.test.ts` 各新增 1 個 it。**預期 2 failed，帶數字的名字列為未採用**（結果：2 failed，帶數字的名字列為未採用）
- [x] 2.2 GREEN：依 design D1 修改 `looksLikeName`，依文案表修改兩個翻譯檔。驗收：`lib/matchmaker/roll-call`、`lib/signup-post`、`components/signup-post`、`components/matchmaker`、`messages`、`i18n` 全綠；`tsc` 0；ESLint 0（結果：相關 947 passed；tsc、ESLint 0）
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped：沒有壞味道）

## 3. 審查（coordinator）
Depends on: §2

- [x] 3.1 文案：兩個翻譯檔與 design 的表逐字比對（結果：由 design 的表寫入，逐字相同）
- [x] 3.2 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：0 critical、4 warning、4 suggestion，處理結果見 design「審查處置」）

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [ ] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh accept-roll-call-names-ending-in-digits offline`；可與下一個 change 一起以最末分支執行
- [ ] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate accept-roll-call-names-ending-in-digits --strict` 0 ERROR
- [ ] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件
- [ ] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh`；可與下一個 change 一起以最末分支執行
- [ ] 4.5 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push
- [ ] 4.6 封存檢查：`openspec validate --specs --strict` 0 ERROR；沒有重複標題；再執行 `land.sh --finish`
