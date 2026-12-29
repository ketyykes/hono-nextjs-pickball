# Execution Plan: add-rule-changes-page

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：內容與頁面一起寫比較不會不一致

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 12 條都與兩版原文相符，沒有漏掉條件
  - [ ] 與常見爭議頁、速查表、常見問題的說法一致
  - [ ] 中英意思相同

## Escalation

- 原文解讀有疑義 → 引用原文，改寫成保守的說法或刪除該條
