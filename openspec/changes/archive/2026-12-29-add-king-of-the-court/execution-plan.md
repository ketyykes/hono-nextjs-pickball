# Execution Plan: add-king-of-the-court

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：一個靜態頁面

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 換場地的方向在 2、3、多面場都成立
  - [ ] 與臨打頁的贏的留場說法一致
  - [ ] 中英自然

## Escalation

- 來源說法衝突 → 寫明沒有官方規則
