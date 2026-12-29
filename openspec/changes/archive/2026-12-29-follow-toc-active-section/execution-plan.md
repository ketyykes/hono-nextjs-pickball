# Execution Plan: follow-toc-active-section

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：只改一個元件與一支 hook 的預設值

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 只捲目錄列，不捲頁面
  - [ ] 減少動態與讀屏的行為符合 spec

## Escalation

- 判定改變後影響到目錄列以外的地方 → 停下來重新評估
