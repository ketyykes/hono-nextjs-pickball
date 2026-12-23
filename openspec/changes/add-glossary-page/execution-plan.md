# Execution Plan: add-glossary-page

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：一個靜態頁與一個搜尋欄

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 規則類的解釋與規則書原文相符
  - [ ] 與首頁、速查表、爭議頁沒有矛盾
  - [ ] 搜尋的無障礙與輸入法行為

## Escalation

- 發現站上其他術語有誤 → 一併列入本 change
