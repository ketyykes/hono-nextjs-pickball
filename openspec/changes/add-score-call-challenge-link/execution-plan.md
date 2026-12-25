# Execution Plan: add-score-call-challenge-link

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：範圍小，集中在一個練習

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 任何情況下同一個種子都得到同一組題目
  - [ ] 一般練習的行為沒有改變
  - [ ] 每日挑戰的題組沒有改變

## Escalation

- 發現題目會受作答影響 → 停下來修正 D1 的做法
