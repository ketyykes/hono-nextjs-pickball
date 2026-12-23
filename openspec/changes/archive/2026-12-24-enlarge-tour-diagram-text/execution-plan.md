# Execution Plan: enlarge-tour-diagram-text

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：只改字級與位置

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 每個圖中文字都達標，且沒有互相重疊
  - [ ] 文案與動畫沒有改變

## Escalation

- 某個瀏覽器的字寬超出範圍 → 調整位置，不降低字級下限
