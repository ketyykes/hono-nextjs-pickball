# Execution Plan: add-practice-drills

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：一個靜態頁

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 每個練習照著做不會犯規，也做得起來
  - [ ] 與指南的術語、規則、好習慣沒有矛盾
  - [ ] 中英文意思相同、讀起來自然

## Escalation

- 某個練習做不起來 → 改掉或移除，不硬湊數量
