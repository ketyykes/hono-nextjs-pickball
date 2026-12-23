# Execution Plan: adopt-2027-rulebook

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：文案與一筆資料

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 新說法與 6.C.1、6.G 原文相符
  - [ ] 站上沒有其他地方仍寫沒有報分就發球是犯規，或寫依 2026 年版
  - [ ] 改名的 Requirement 沒有殘留引用、沒有遺漏 Scenario

## Escalation

- 發現其他說法與 2027 年版衝突 → 一併列入本 change
