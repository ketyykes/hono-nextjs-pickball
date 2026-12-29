# Tasks: follow-toc-active-section

> **commit**：RED `test:`、GREEN `feat:`／`fix:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [ ] 1.1 驗收（指令）：分支正確、工作樹乾淨；起點記錄到 environment.md

## 2. 實作
Depends on: §1

- [ ] 2.1 RED（真紅燈）：更新 `components/guide/TocBar.test.tsx`（2 個新 it、1 個加斷言）與 `hooks/useScrollSpy.test.ts`（1 個新 it）。**預期 4 個斷言失敗**
- [ ] 2.2 GREEN：修改 `components/guide/TocBar.tsx` 與 `hooks/useScrollSpy.ts`，加 E2E。驗收：新測試與 `components/guide`、`app` 全綠；`tsc` 0；ESLint 0
- [ ] 2.3 REFACTOR：沒有壞味道就註記 skipped

## 3. 文件與審查
Depends on: §2

- [ ] 3.1 文件：沒有新路由或慣例，註記 skipped
- [ ] 3.2 文案：沒有變更，註記 skipped
- [ ] 3.3 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由

## 4. 驗收、合併與封存（coordinator）
Depends on: §3

- [ ] 4.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh follow-toc-active-section offline`
- [ ] 4.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate follow-toc-active-section --strict` 0 ERROR
- [ ] 4.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件
- [ ] 4.4 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/follow-toc-active-section follow-toc-active-section`（可與相疊的 change 共用）
- [ ] 4.5 目視：375 與 1280 寬，讀到最後一段時的目錄列
- [ ] 4.6 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh`，再以 `terms.py` 把新用語追加到術語表；不 push
- [ ] 4.7 封存檢查：`openspec validate --specs --strict` 0 ERROR；Purpose 不是 TBD；再執行 `land.sh --finish`
