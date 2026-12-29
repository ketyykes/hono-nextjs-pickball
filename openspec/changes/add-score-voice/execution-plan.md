# Execution Plan: add-score-voice

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：集中在計分板

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 念的順序與報分規則相同
  - [ ] 錄影與螢幕常亮不受影響
  - [ ] 按鈕不蓋到綁定場次的球員姓名

## Escalation

- 按鈕與內容重疊 → 調整位置，不縮小到 44px 以下
