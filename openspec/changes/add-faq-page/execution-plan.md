# Execution Plan: add-faq-page

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：範圍小，沿用既有的靜態頁寫法

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 規則的說法與指南、常見爭議頁一致
  - [ ] 答案短、清楚，中英意思相同
  - [ ] 事實有 design 列出的依據

## Escalation

- 首頁快照出現入口以外的差異 → 停下來檢查
