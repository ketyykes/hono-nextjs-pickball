# Execution Plan: fix-tour-short-landscape-clipping

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：改動小於 10 行

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 只影響 `short` 變體
  - [ ] 其他橫放尺寸沒有退步

## Escalation

- 其他尺寸因此失敗 → 停下重新評估
