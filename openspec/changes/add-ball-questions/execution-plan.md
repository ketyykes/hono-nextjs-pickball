# Execution Plan: add-ball-questions

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：只有資料與文案

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 球裂開的說法與 10.G 相符
  - [ ] 室內外球的說法與指南一致
  - [ ] 文案沒有殘留題數

## Escalation

- 規則原文有疑義 → 引用原文
