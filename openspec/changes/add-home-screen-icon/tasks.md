# Tasks: add-home-screen-icon

> **commit**：RED `test:`、GREEN `feat:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md（結果：工作樹乾淨，起點見 environment.md）

## 2. 圖示與名稱
Depends on: §1

- [x] 2.1 RED（真紅燈）：`app/[locale]/layout.metadata.test.ts` 新增 1 個 it，新增 `app/home-screen-icon.test.ts`（1 個 it）。**預期前者斷言失敗，後者讀不到檔案**（結果：真紅燈：metadata 斷言失敗，圖示檔讀不到）
- [x] 2.2 GREEN：依 design 新增產圖腳本、圖示、文案與 metadata；新增 E2E。驗收：新測試全綠；`app`、`messages`、`i18n` 全綠；`tsc` 0；ESLint 0（結果：app、messages、i18n 共 266 passed；tsc 0；ESLint 0）
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped，沒有壞味道）

## 3. 文件與審查
Depends on: §2

- [x] 3.1 文件：前端 `CLAUDE.md` 記下圖示的產生方式與不宣告網頁 App 的原因（結果：已記下產生方式與不宣告網頁 App 的原因）
- [x] 3.2 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：critical 0、warning 3、suggestion 5 全部處理，見 design「審查處置」）

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [ ] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-home-screen-icon offline`
- [ ] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-home-screen-icon --strict` 0 ERROR
- [ ] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件
- [ ] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-home-screen-icon add-home-screen-icon`（可與相疊的 change 共用）
- [ ] 4.5 目視：圖示原尺寸與縮小到 60px
- [ ] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`；不 push
- [ ] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；再執行 `land.sh --finish`
