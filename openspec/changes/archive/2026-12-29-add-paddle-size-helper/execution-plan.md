# Execution Plan: add-paddle-size-helper

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：範圍小，計算為純函式

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 換算與取尺寸正確，與指南一致
  - [ ] 文案清楚，中英意思相同
  - [ ] 沒有推薦商品

## Escalation

- 與指南的說法衝突 → 以指南為準，不另立標準
