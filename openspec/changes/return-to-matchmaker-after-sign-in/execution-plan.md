# Execution Plan: return-to-matchmaker-after-sign-in

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：範圍小

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] `from` 不能導向站外
  - [ ] 兩個語系的導回網址都正確，失敗後再試仍有效
  - [ ] 由其他頁面登入的行為不變

## Escalation

- 需要改後端 → 停下來回報
