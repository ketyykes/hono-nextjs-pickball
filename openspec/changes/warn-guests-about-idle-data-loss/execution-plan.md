# Execution Plan: warn-guests-about-idle-data-loss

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
  - [ ] 文案沒有超出官方文件的說法
  - [ ] 沒有 hydration 不一致
  - [ ] 雲端模式與其他瀏覽器的畫面不變

## Escalation

- 既有 E2E 因新增連結而定位到兩個元素 → 改提示的連結文字，不改既有測試
