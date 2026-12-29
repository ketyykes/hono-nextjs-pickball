# Execution Plan: add-open-play-bingo

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：範圍集中在一個元件與兩個小模組

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 抽卡、連線、保存與狀態訊息符合 spec
  - [ ] 題目善意、清楚，中英意思相同
  - [ ] 沿用既有元件，沒有多餘的抽象

## Escalation

- 字放不進格子 → 先縮短文案，不縮小字級
