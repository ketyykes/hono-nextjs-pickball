# Execution Plan: serve-site-cjk-subset

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：範圍集中在字型載入

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 範圍重疊時的優先順序在三種瀏覽器都成立
  - [ ] 字形、度量與排版特性和套件相同
  - [ ] 腳本可重現，來源有釘住版本與雜湊

## Escalation

- 截圖比對出現差異 → 停下來查明，不以視覺相近帶過
