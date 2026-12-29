# Execution Plan: add-warmup-timer

## Mode

inline（coordinator 直接實作）；完成後由獨立 subagent 審查。不使用 git worktree（environment.md）。

## Per-task contract

- 真紅燈先執行、記下結果與失敗原因再 commit。

## Roles

### Implementer

- **執行者**：coordinator
- **rationale**：範圍集中在一個元件與一組純函式

### Spec Reviewer 與 Code-Quality Reviewer（合併為一次）

- **default_model**: `opus`
- **rationale**：與其他 change 一致；不使用 haiku。
- **Review checklist**:
  - [ ] 計時、焦點、讀屏與螢幕常亮的行為符合 spec
  - [ ] 動作的說明安全、清楚，且與來源相符
  - [ ] 文案自然，中英意思相同

## Escalation

- 需要改動計分板的螢幕常亮 → 停下來重新評估
