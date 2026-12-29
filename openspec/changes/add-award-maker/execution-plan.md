# Execution Plan: add-award-maker

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：沿用臨打告示的做法

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 列印只有獎狀，不影響其他頁的列印方向
  - [ ] 獎項與賀詞善意、通順，中英意思相同
  - [ ] 名字沒有被儲存或送出

## Escalation

- 其他頁的列印方向改變 → 停下來修正
