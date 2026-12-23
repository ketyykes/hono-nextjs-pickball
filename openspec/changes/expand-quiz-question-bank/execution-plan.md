# Execution Plan: expand-quiz-question-bank

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：只有題庫資料

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 逐題對照 2026 與 2027 年版規則書原文，答案與解說都成立
  - [ ] 錯誤選項沒有一個其實也對
  - [ ] 與指南、速查表、爭議頁的說法不矛盾
  - [ ] 英文自然，中英意思相同

## Escalation

- 某題在兩版規則書答案不同 → 換題
