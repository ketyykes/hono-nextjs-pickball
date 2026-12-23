# Execution Plan: add-tournament-schedules

## Mode

inline（coordinator 直接實作），審查由獨立 subagent 執行。一個純函式模組加一個伺服器渲染頁，程式碼與文案已定稿在 design。不使用 git worktree（environment.md）。順序為 §2 → §3 → §4 → §5。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit；與 tasks 不符時停下，先改文件。
- RED commit 有型別錯誤，主 repo 的 Stop hook 會擋，所以 RED 與其 GREEN 在同一次作業內連續完成。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：見 Mode

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：賽程正確性與中英文案都需要判斷；不使用 haiku。
- **Review checklist**:
  - [ ] 每個 Scenario 都有名稱逐字相同的測試，斷言符合 WHEN／THEN
  - [ ] 賽程正確：另外手算 6、7 隊循環賽與 6、12 隊單淘汰
  - [ ] 輪轉表的列印與內容不變
  - [ ] 既有測試只加項目
  - [ ] 沒有 `dark:`、寫死的漢字、emoji、官方規則的未查證說法

## Escalation

- 16 隊的表印不進一頁 → 先縮小間距，仍不行就停下改 design，不改測試
