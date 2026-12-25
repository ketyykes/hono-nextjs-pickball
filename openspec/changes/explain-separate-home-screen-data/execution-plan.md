# Execution Plan: explain-separate-home-screen-data

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：範圍小

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 只在資料真的分開時顯示
  - [ ] 說明沒有超出官方文件的說法

## Escalation

- 說法查不到官方依據 → 停下來回報
