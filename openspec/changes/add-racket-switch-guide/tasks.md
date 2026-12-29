# Tasks: add-racket-switch-guide

> **commit**：RED `test:`、GREEN `feat:`／`fix:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [ ] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md

## 2. 實作
Depends on: §1

- [ ] 2.1 RED（真紅燈）：新增 `app/[locale]/from-other-sports/page.test.tsx`（4 個 it），更新 `app/[locale]/tools/page.test.tsx`。**預期前者載入失敗，後者執行失敗**
- [ ] 2.2 GREEN：依 design 新增頁面、資料、文案與入口，加入 `PUBLIC_PATHS`、`PageNamespace`、`data/tools.ts`；更新清單測試、首頁快照與 E2E。驗收：新測試全綠；`app`、`components/guide`、`messages`、`i18n`、`data` 全綠；`tsc` 0；ESLint 0
- [ ] 2.3 REFACTOR：沒有壞味道就註記 skipped

## 3. 文件與審查
Depends on: §2

- [ ] 3.1 文件：前端 `CLAUDE.md` 的路由清單加一條
- [ ] 3.2 文案：兩個翻譯檔與 design 的表一致
- [ ] 3.3 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [ ] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-racket-switch-guide offline`
- [ ] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-racket-switch-guide --strict` 0 ERROR
- [ ] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件
- [ ] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-racket-switch-guide add-racket-switch-guide`（可與相疊的 change 共用）
- [ ] 4.5 目視：320、375 與 1280 寬，中英各一；首頁入口
- [ ] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`，再以 `terms.py` 把新用語追加到術語表；不 push
- [ ] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；Purpose 不是 TBD；再執行 `land.sh --finish`
