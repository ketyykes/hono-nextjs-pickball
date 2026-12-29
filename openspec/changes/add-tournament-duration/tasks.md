# Tasks: add-tournament-duration

> **commit**：RED `test:`、GREEN `feat:`／`fix:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [ ] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md

## 2. 實作
Depends on: §1

- [ ] 2.1 RED（真紅燈）：新增 `lib/tournament/duration.test.ts`、`components/tournament/DurationEstimator.test.tsx`，更新 `app/[locale]/tournament/page.test.tsx`。**預期兩檔載入失敗、頁面 1 項失敗**
- [ ] 2.2 GREEN：新增純函式與元件，賽程表頁引用。驗收：`lib/tournament`、`components/tournament`、`app` 全綠；`tsc` 0；ESLint 0
- [ ] 2.3 REFACTOR：沒有壞味道就註記 skipped

## 3. 文件與審查
Depends on: §2

- [ ] 3.1 文件：前端 `CLAUDE.md` 的比賽賽程表一條
- [ ] 3.2 文案：兩個翻譯檔與 design 的表一致
- [ ] 3.3 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [ ] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-tournament-duration offline`
- [ ] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-tournament-duration --strict` 0 ERROR
- [ ] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件
- [ ] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-tournament-duration add-tournament-duration`（可與相疊的 change 共用）
- [ ] 4.5 目視：`/tournament` 的 320、375、1280 寬中英
- [ ] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`，再以 `terms.py` 把新用語追加到術語表；不 push
- [ ] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；Purpose 不是 TBD；再執行 `land.sh --finish`
