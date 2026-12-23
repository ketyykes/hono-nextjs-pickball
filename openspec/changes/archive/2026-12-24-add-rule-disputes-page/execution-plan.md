# Execution Plan: add-rule-disputes-page

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：一個靜態頁與一個按鈕

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 11 條逐條對照規則書原文，答案、理由與條號都正確
  - [ ] 與指南、速查表、測驗題庫沒有矛盾
  - [ ] 分享內容貼在群組裡看得懂

## Escalation

- 規則書原文不支持某條答案 → 移除該條，不自行解釋
