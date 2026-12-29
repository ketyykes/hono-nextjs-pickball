# Execution Plan: suggest-pause-before-delete

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：改動集中在一個元件

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 說明在任何狀態下都正確
  - [ ] 中英意思相同
  - [ ] 暫停後焦點回到原本的按鈕

## Escalation

- 矮視窗放不下 → 縮短文字
