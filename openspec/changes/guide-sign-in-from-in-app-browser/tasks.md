# Tasks: guide-sign-in-from-in-app-browser

> **commit**：RED `test:`、GREEN `feat:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [ ] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md

## 2. 辨識與提示
Depends on: §1

- [ ] 2.1 RED（真紅燈）：新增 `lib/in-app-browser.test.ts`（1 個 it）與 `components/auth/LoginForm.in-app.test.tsx`（3 個 it）。**預期前者載入失敗，後者前 2 個 it 失敗、第 3 個加入即綠**
- [ ] 2.2 GREEN：依 design 新增辨識函式、提示元件與文案，接到登入表單，新增 `tests/e2e/i18n/login-in-app.spec.ts`。驗收：新測試 4 passed；登入頁既有測試零修改全綠；`tsc` 0；ESLint 0
- [ ] 2.3 REFACTOR：沒有壞味道就註記 skipped

## 3. 文件與審查
Depends on: §2

- [ ] 3.1 文件：前端 `CLAUDE.md` 的 `lib/` 清單加上 `in-app-browser.ts`
- [ ] 3.2 文案：兩個翻譯檔與 design 的表逐字比對
- [ ] 3.3 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [ ] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh guide-sign-in-from-in-app-browser offline`
- [ ] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate guide-sign-in-from-in-app-browser --strict` 0 ERROR
- [ ] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件
- [ ] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/guide-sign-in-from-in-app-browser guide-sign-in-from-in-app-browser`（可與相疊的 change 共用）
- [ ] 4.5 目視：320 與 1280 寬，中英各一；LINE 與其他 App
- [ ] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push
- [ ] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；再執行 `land.sh --finish`
