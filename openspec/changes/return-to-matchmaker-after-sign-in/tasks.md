# Tasks: return-to-matchmaker-after-sign-in

> **commit**：RED `test:`、GREEN `feat:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨，起點見 environment.md）

## 2. 登入後回到原頁
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增三個單元測試檔（5 個 it），更新閒置資料提示測試的登入連結。**預期純函式測試因模組不存在而失敗，其餘為斷言失敗**（結果：真紅燈：login-return.test.ts 因模組不存在而失敗，其餘 4 個為斷言失敗）
- [x] 2.2 GREEN：依 design 新增 `lib/auth/login-return.ts` 並接到三個元件；新增 E2E。驗收：新測試全綠；`components`、`lib/auth`、參賽者頁既有測試全綠；`tsc` 0；ESLint 0（結果：components、lib/auth、app/[locale] 共 223 檔／899 passed；tsc 0、ESLint 0；E2E 待合併前執行）
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped：沒有壞味道）

## 3. 文件與審查
Depends on: §2

- [x] 3.1 文件：前端 `CLAUDE.md` 的 `/login` 一節（結果：已更新 `/login` 一節）
- [x] 3.2 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：critical 0、warning 1、suggestion 5 全部處理，見 design「審查處置」）

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [ ] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh return-to-matchmaker-after-sign-in offline`
- [ ] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate return-to-matchmaker-after-sign-in` 通過；`--strict` 0 ERROR、恰 4 個本文過長的 WARNING（design D5）
- [ ] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件
- [ ] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/return-to-matchmaker-after-sign-in return-to-matchmaker-after-sign-in`（可與相疊的 change 共用）
- [ ] 4.5 目視：不適用，沒有畫面變更；由 E2E 確認流程
- [ ] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push
- [ ] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；再執行 `land.sh --finish`
