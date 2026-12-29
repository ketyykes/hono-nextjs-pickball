# Execution Plan: cover-delete-midmatch-e2e

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：只有一條測試

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 缺人的場次排在前面，能重現舊版的問題
  - [ ] 沒有改到產品程式碼

## Escalation

- 在舊版不會失敗 → 測試無效，重寫
