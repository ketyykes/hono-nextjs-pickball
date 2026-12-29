# Execution Plan: split-tools-learning-group

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：改動集中在一頁

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 每一項仍在，沒有遺漏或重複
  - [ ] 規格的取代關係正確
  - [ ] 分類名稱中英自然

## Escalation

- 分類連結在窄螢幕溢出 → 調整版面
