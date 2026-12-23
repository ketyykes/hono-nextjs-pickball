# Execution Plan: add-live-board-venue-display

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：集中在一個元件

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 任何離開方式都不會留在全螢幕
  - [ ] 不顯示公開白名單以外的資料
  - [ ] 版面在極端場地數與長名字下可讀

## Escalation

- 8 面場地在 1024×768 放不下 → 停下重新評估版面
