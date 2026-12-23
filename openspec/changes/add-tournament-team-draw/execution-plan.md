# Execution Plan: add-tournament-team-draw

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：重用既有賽程與分享模組

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 抽籤公平，隊名與對戰沒有對錯
  - [ ] 次數與保存沒有漏洞讓結果無聲消失
  - [ ] 分享文字貼在群組裡看得懂

## Escalation

- 需要改賽程演算法或列印版面 → 停下來重新評估範圍
