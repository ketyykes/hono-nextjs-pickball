# Execution Plan: fix-tour-caption-edge-and-print-court

## Mode

inline（coordinator 直接實作），審查由獨立 subagent 執行。兩處樣式合計約 10 行，派工的交接成本高於實作本身。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit；與 tasks 不符時停下，先改文件。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：見 Mode

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 每個 Scenario 都有名稱逐字相同的測試，斷言符合 WHEN／THEN
  - [ ] 螢幕上的球場圖與手機橫放版面不變
  - [ ] 既有測試的斷言未修改

## Escalation

- 既有的矮螢幕或 320px 版面測試失敗 → 停下，改 design D1，不放寬測試
