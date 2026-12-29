# Execution Plan: add-king-court-sign

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：一個選項

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 步驟與玩法頁一致
  - [ ] 四上四下與贏的留場的告示沒有改變
  - [ ] 印成一頁

## Escalation

- 印到第二頁 → 縮短文字
