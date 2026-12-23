# Execution Plan: add-court-setup-guide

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
  - [ ] 尺寸與量測方式與規則書原文相符
  - [ ] 照著步驟做，真的會得到標準場地
  - [ ] 與首頁場地段落、速查表沒有矛盾

## Escalation

- 發現站上其他尺寸有誤 → 一併列入本 change
