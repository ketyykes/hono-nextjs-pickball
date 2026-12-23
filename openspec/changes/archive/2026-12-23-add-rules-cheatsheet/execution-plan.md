# Execution Plan: add-rules-cheatsheet

## Mode

inline（coordinator 直接實作），審查由獨立 subagent 執行。

改動小且程式碼、文案與測試都已定稿在 design 與 test-plan，派工的交接成本高於實作本身。不使用 git worktree（environment.md）。順序為 §2 → §3 → §4 → §5。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit；與 tasks 不符時停下，先改文件。
- RED commit 有型別錯誤，主 repo 的 Stop hook 會擋，所以 RED 與其 GREEN 在同一次作業內連續完成。
- design 的程式碼與文案原樣使用；需要調整時同步改 design。
- 只跑單檔與 tasks 所列目錄的測試。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：見 Mode

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：重點是濃縮後的規則是否仍正確，需要較強的判斷力；不使用 haiku。
- **Review checklist**:
  - [ ] 每個 Scenario 都有名稱逐字相同的測試，斷言符合 WHEN／THEN
  - [ ] 每一句文案都能在首頁指南找到依據，沒有因濃縮而失準，中英意思相同
  - [ ] 既有測試只有授權清單內的修改
  - [ ] 列印規則不影響首頁與對戰分配的列印
  - [ ] 沒有 `dark:`、寫死的漢字、emoji

## Escalation

- 審查與實作對規則敘述的看法不同 → 以 2026 規則書原文為準
- 印不進一頁 → 先縮間距，再刪減文案；不縮小字級
